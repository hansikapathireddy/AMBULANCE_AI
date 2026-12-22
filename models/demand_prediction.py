
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestRegressor


# ==========================================
# AMBULANCE AI - DEMAND PREDICTION
# Academic demonstration using sample data
# ==========================================

np.random.seed(42)


# SAMPLE TRAINING DATA

zones = ["Zone A", "Zone B", "Zone C", "Zone D"]

records = []

for zone in zones:
    for hour in range(24):
        for weekend in [0, 1]:

            # Sample demand pattern for demonstration
            base_demand = {
                "Zone A": 8,
                "Zone B": 5,
                "Zone C": 10,
                "Zone D": 6
            }

            demand = base_demand[zone]

            if 8 <= hour <= 11:
                demand += 4

            if 17 <= hour <= 21:
                demand += 6

            if weekend == 1:
                demand += 2

            demand += np.random.randint(-2, 3)

            demand = max(0, demand)

            records.append({
                "zone": zone,
                "hour": hour,
                "weekend": weekend,
                "demand": demand
            })


# CREATE DATAFRAME

data = pd.DataFrame(records)


# CONVERT ZONE INTO NUMERIC VALUES

zone_mapping = {
    "Zone A": 0,
    "Zone B": 1,
    "Zone C": 2,
    "Zone D": 3
}

data["zone"] = data["zone"].map(zone_mapping)


# TRAIN MACHINE LEARNING MODEL

X = data[["zone", "hour", "weekend"]]
y = data["demand"]

model = RandomForestRegressor(
    n_estimators=100,
    random_state=42
)

model.fit(X, y)


# PREDICTION FUNCTION

def predict_demand(zone, hour, weekend=0):

    if zone not in zone_mapping:
        return None

    if not 0 <= hour <= 23:
        return None

    zone_number = zone_mapping[zone]

    input_data = pd.DataFrame([{
        "zone": zone_number,
        "hour": hour,
        "weekend": weekend
    }])

    prediction = model.predict(input_data)[0]

    return round(prediction)


# TEST PREDICTION

if __name__ == "__main__":

    print("\n================================")
    print(" AMBULANCE AI DEMAND PREDICTION")
    print("================================")

    for zone in zones:

        result = predict_demand(
            zone=zone,
            hour=18,
            weekend=0
        )

        print(f"{zone}: Predicted demand = {result}")

    print("================================")
    print("Demo prediction completed!")
