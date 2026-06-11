from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Cubicación API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routers import products, vehicles, simulator

app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(vehicles.router, prefix="/api/vehicles", tags=["vehicles"])
app.include_router(simulator.router, prefix="/api/simulator", tags=["simulator"])


@app.get("/")
def root():
    return {"message": "Cubicación API v1.0"}
