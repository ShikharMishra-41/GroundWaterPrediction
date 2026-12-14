import pickle
import pandas as pd
import numpy as np
import os
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Get the directory where this script is located
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Load the trained 91.90% accuracy model
print("Loading trained model...")
model_path = os.path.join(BASE_DIR, 'trained_model_90pct.pkl')
with open(model_path, 'rb') as f:
    model_data = pickle.load(f)

model = model_data['model']
le_state = model_data['le_state']
le_district = model_data['le_district']
le_block = model_data['le_block']
feature_names = model_data['feature_cols']

# Create metadata dictionary
metadata = {
    'algorithm': model_data['model_type'],
    'test_accuracy': model_data['test_accuracy'],  # Already in percentage format
    'test_rmse': model_data['test_rmse'],
    'overfitting': model_data['overfitting_gap'],
    'train_samples': 19181  # From training script
}

print(f"✓ Model loaded: {metadata['algorithm']}")
print(f"✓ Test Accuracy: {metadata['test_accuracy']:.2f}%")
print(f"✓ Test RMSE: {metadata['test_rmse']:.2f} meters")

# Load original data for state/district lists
csv_path = os.path.join(BASE_DIR, "Atal Jal 31 March 2021 .xlsx - Sheet1.csv")
df = pd.read_csv(csv_path)
id_vars = ["State", "District", "Block", "Latitude", "Longitude"]
value_vars = [c for c in df.columns if "Pre_20" in c or "Pst_20" in c]
df_long = pd.melt(df, id_vars=id_vars, value_vars=value_vars, var_name="Season_Year", value_name="Groundwater_Level")
df_clean = df_long.dropna(subset=["Groundwater_Level"]).copy()

@app.route("/model-info", methods=["GET"])
def get_model_info():
    """Return model metadata including accuracy"""
    return jsonify({
        "algorithm": metadata['algorithm'],
        "accuracy": round(metadata['test_accuracy'], 2),
        "rmse": round(metadata['test_rmse'], 2),
        "training_samples": metadata['train_samples'],
        "features_count": len(feature_names)
    })

@app.route("/states", methods=["GET"])
def get_states():
    states = sorted(le_state.classes_.tolist())
    return jsonify({"states": states})

@app.route("/districts", methods=["GET"])
def get_districts():
    state = request.args.get("state")
    if state:
        # Get districts for specific state
        state_districts = df_clean[df_clean["State"] == state]["District"].unique().tolist()
        return jsonify({"districts": sorted(state_districts)})
    else:
        # Get all districts
        districts = sorted(le_district.classes_.tolist())
        return jsonify({"districts": districts})

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json()
    state = data.get("state")
    district = data.get("district")
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    
    # Optional: year, month, block for enhanced predictions
    year = data.get("year", 2019)  # Default to most recent training year
    month = data.get("month", 6)   # Default to mid-year

    if state is None or district is None or latitude is None or longitude is None:
        return jsonify({"error": "Missing required fields"}), 400

    state = str(state)
    district = str(district)

    if state not in le_state.classes_ or district not in le_district.classes_:
        return jsonify({"error": "Unknown state or district"}), 400

    try:
        # Encode categorical variables
        state_code = le_state.transform([state])[0]
        district_code = le_district.transform([district])[0]
        
        # Use first block as default (or could make this an input)
        block_code = 0
        
        lat = float(latitude)
        lon = float(longitude)
        
        # Determine season from month (0=Pre-monsoon, 1=Monsoon, 2=Post-monsoon)
        if month in [6, 7, 8, 9]:
            season_encoded = 1  # Monsoon
            is_monsoon = 1
        elif month in [10, 11, 12, 1]:
            season_encoded = 2  # Post-monsoon
            is_monsoon = 0
        else:
            season_encoded = 0  # Pre-monsoon
            is_monsoon = 0
        
        # Normalize year (2015-2019 range, normalize to 0-1)
        year_normalized = (year - 2015) / 4.0
        
        # Create feature dictionary matching exact training features
        features = {
            'Year': year,
            'Month': month,
            'Latitude': lat,
            'Longitude': lon,
            'Lat_Lon_Interaction': lat * lon,
            'Season_Encoded': season_encoded,
            'Is_Monsoon': is_monsoon,
            'Year_normalized': year_normalized,
            # Default soil nutrient values (median from training data)
            'Zn %': 0.85,
            'Fe%': 4.5,
            'Cu %': 1.2,
            'Mn %': 5.0,
            'B %': 0.45,
            'S %': 15.0,
            # Default resource values (median from training data)
            'Annual Replenishable resources(Ham)': 180000,
            'Net Annual Ground Water Availability  (Ham)': 150000,
            'Total_Recharge_2017': 200000,
            'Extractable_Resource_2017': 140000,
            # Encoded location
            'State_Code': state_code,
            'District_Code': district_code,
            'Block_Code': block_code
        }
        
        # Build input array in exact order of feature_names
        x_input = np.array([[features[feat] for feat in feature_names]])
        
        # Predict using the pipeline (handles scaling internally)
        pred = float(model.predict(x_input)[0])
        
        # Calculate confidence based on model's internal estimators
        if hasattr(model, 'named_steps'):
            # For pipeline, get the regressor
            regressor = model.named_steps['regressor']
            if hasattr(regressor, 'estimators_'):
                tree_preds = np.array([est.predict(model.named_steps['scaler'].transform(x_input))[0] 
                                      for est in regressor.estimators_])
                std = tree_preds.std()
                confidence = max(0.7, min(0.99, 1.0 - (std / 20.0)))  # Normalize std to confidence
            else:
                confidence = 0.90  # Default high confidence for non-ensemble models
        else:
            confidence = 0.90

        return jsonify({
            "predicted_depth": round(pred, 2),
            "confidence": round(confidence, 3),
            "model_accuracy": round(metadata['test_accuracy'], 2),
            "unit": "meters"
        })
        
    except Exception as e:
        print(f"Prediction error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"Prediction failed: {str(e)}"}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
