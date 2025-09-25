# backend/main.py

from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from typing import List, AsyncGenerator
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from langchain.memory import ConversationBufferWindowMemory
from langchain.agents import create_react_agent, AgentExecutor, Tool
from langchain_community.tools import DuckDuckGoSearchRun
from langchain_core.prompts import PromptTemplate
from langchain_ollama.llms import OllamaLLM

from . import models, schemas
from .database import SessionLocal, engine

# --- DB Init ---
models.Base.metadata.create_all(bind=engine)

# --- FastAPI App ---
app = FastAPI(
    title="History Simulator Agent API",
    description="A conversational agent for exploring alternate historical timelines.",
    version="8.0.0" # Final Professional Version
)

# --- CORS ---
origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- DB Session ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Custom Database Search Tool ---
def search_database(query: str) -> str:
    db_session = SessionLocal()
    try:
        results = (
            db_session.query(models.Simulation)
            .filter(models.Simulation.scenario.ilike(f"%{query}%"))
            .limit(3)
            .all()
        )
        if not results:
            return "No relevant timelines found in the database."
        formatted = [{"id": res.id, "scenario": res.scenario} for res in results]
        return f"Found saved timelines: {formatted}"
    except Exception as e:
        return f"Error searching database: {str(e)}"
    finally:
        db_session.close()

# --- Ollama LLM ---
llm = OllamaLLM(model="codellama:7b-instruct")

# --- Tools for ReAct Agent ---
research_tools = [
    Tool(
        name="Database Search",
        func=search_database,
        description="Use this tool FIRST to search for previously saved timelines. Input should be a simple keyword from the user's question."
    ),
    Tool(
        name="Web Search",
        func=DuckDuckGoSearchRun().run,
        description="Use this tool if the database has no relevant timelines to find key facts, dates, or figures related to the user's question."
    ),
]

# --- Research Agent Prompt ---
research_prompt_template_str = """
You are a creative history simulator. Your goal is to generate a detailed alternate history for the user.
TOOLS:
------
You have access to the following tools: {tools}
To use a tool, please use the following format:
Thought: Do I need to use a tool? Yes.
Action: The name of the tool to use, which must be one of [{tool_names}]
Action Input: The input to the tool.
Observation: The result of the action.

When you have a response for the user, you MUST use the format:
Thought: I now know the final answer.
Final Answer: [A detailed, well-structured alternate history.]

BEGIN!
Previous conversation history:
{chat_history}
New input: {input}
{agent_scratchpad}
"""
research_prompt = PromptTemplate.from_template(research_prompt_template_str)
memory = ConversationBufferWindowMemory(k=3, memory_key="chat_history", return_messages=True)

# --- The "Self-Healing" Function for the Agent ---
def handle_agent_error(error: Exception) -> str:
    """A custom error handler for the agent to fix its own mistakes."""
    raw_output_from_llm = str(error)
    print(f"--- Agent Parsing Error ---")
    print(f"The agent's raw output could not be parsed. Raw output: '{raw_output_from_llm}'")
    
    try:
        original_input = memory.chat_memory.messages[-2].content
    except (IndexError, AttributeError):
        original_input = "the user's last question"

    rescue_prompt = f"""You are a helpful assistant. The previous AI agent response was malformed and could not be parsed. Your task is to extract the intended final answer from it. Based on the following raw text, please provide a complete and well-formatted answer to the user's question.

    USER'S QUESTION: "{original_input}"

    AGENT'S RAW (MALFORMED) OUTPUT:
    ---
    {raw_output_from_llm}
    ---

    Your final, corrected answer:"""
    
    print("Attempting to self-heal by calling LLM with rescue prompt...")
    corrected_response = llm.invoke(rescue_prompt)
    print(f"Self-healing successful. Returning corrected response.")
    
    return corrected_response

# --- Agent Definition ---
agent = create_react_agent(llm, research_tools, research_prompt)
research_agent_executor = AgentExecutor(
    agent=agent,
    tools=research_tools,
    memory=memory,
    verbose=True,
    max_iterations=15,
    handle_parsing_errors=handle_agent_error,
)

# --- Helper function to save to DB ---
def save_simulation_to_db(scenario: str, timeline: str):
    if scenario.lower().startswith("what if") and timeline and "Agent stopped" not in timeline:
        db_session = SessionLocal()
        try:
            db_simulation = models.Simulation(scenario=scenario, timeline=timeline)
            db_session.add(db_simulation)
            db_session.commit()
            print(f"--- Saved simulation for scenario: {scenario} ---")
        except Exception as e:
            print(f"DB save failed: {e}")
        finally:
            db_session.close()

# --- API Endpoints ---
@app.post("/simulate", summary="Start or continue a conversation")
async def run_conversation_turn(request: schemas.SimulationRequest):
    user_input = request.scenario.strip()
    
    # This logic is now clean and simple, trusting the self-healing agent.
    async def stream_and_save():
        full_response = ""
        async for chunk in research_agent_executor.astream({"input": user_input}):
            if "output" in chunk:
                output_chunk = chunk["output"]
                full_response += output_chunk
                yield output_chunk
        
        save_simulation_to_db(user_input, full_response)

    return StreamingResponse(stream_and_save(), media_type="text/plain")

@app.post("/reset", summary="Reset the agent's memory")
def reset_memory():
    memory.clear()
    print("Agent memory cleared.")
    return {"status": "Memory cleared"}

@app.get("/simulations", response_model=List[schemas.Simulation], summary="Get All Saved Timelines")
def get_all_simulations(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    simulations = db.query(models.Simulation).offset(skip).limit(limit).all()
    return simulations