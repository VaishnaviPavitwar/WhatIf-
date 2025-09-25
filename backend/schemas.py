# backend/schemas.py
import datetime
from pydantic import BaseModel

# NEW: This schema is now only for the data coming IN from the user.
class SimulationRequest(BaseModel):
    scenario: str

# This schema defines the full data structure, including the generated timeline.
# It will be used for database operations and for sending data OUT to the user.
class SimulationBase(BaseModel):
    scenario: str
    timeline: str

# This schema is used when creating a new record in the database.
class SimulationCreate(SimulationBase):
    pass

# This schema is used when reading data from the database.
class Simulation(SimulationBase):
    id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True