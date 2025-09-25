# models.py
import datetime
from sqlalchemy import Column, Integer, String, DateTime
from .database import Base

class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(Integer, primary_key=True, index=True)
    scenario = Column(String, index=True)
    timeline = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)