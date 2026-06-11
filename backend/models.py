from sqlalchemy import Column, Integer, String, Float, Boolean, Text
from database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    reference = Column(String, unique=True, index=True, nullable=False)
    brand = Column(String, nullable=False)
    category = Column(String, default="")
    height = Column(Float, nullable=False)   # cm
    width = Column(Float, nullable=False)    # cm
    depth = Column(Float, nullable=False)    # cm
    weight = Column(Float, nullable=False)   # kg
    # volume calculated = height * width * depth / 1_000_000 (m³)

    can_lay_down = Column(Boolean, default=False)
    can_tilt_side = Column(Boolean, default=False)
    can_upside_down = Column(Boolean, default=False)
    can_stack = Column(Boolean, default=True)
    max_stack = Column(Integer, default=1)
    is_fragile = Column(Boolean, default=False)
    observations = Column(Text, default="")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    internal_height = Column(Float, nullable=False)  # cm
    internal_width = Column(Float, nullable=False)   # cm
    internal_length = Column(Float, nullable=False)  # cm
    max_weight = Column(Float, nullable=False)        # kg
    # volume = height * width * length / 1_000_000 (m³)
    notes = Column(Text, default="")
