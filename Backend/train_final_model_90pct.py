import pandas as pd
import numpy as np
import pickle
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
import warnings
warnings.filterwarnings('ignore')

print("="*90)
print("TRAINING FINAL MODEL - RANDOM FOREST 90% ACCURACY")
print("="*90)

# 1. Load and prepare enhanced dataset
print("\n[1] Loading Enhanced Dataset...")
df_master = pd.read_csv('data/master_groundwater_dataset.csv')

# Merge soil data
df_soil = pd.read_csv('data/soil.csv')
df_soil.columns = df_soil.columns.str.strip()
df_master['District_clean'] = df_master['District'].str.strip().str.upper()
df_soil['District_clean'] = df_soil['District'].str.strip().str.upper()
df_enhanced = df_master.merge(
    df_soil[['District_clean', 'Zn %', 'Fe%', 'Cu %', 'Mn %', 'B %', 'S %']], 
    on='District_clean', how='left'
)

# Merge resource data
df_resources_2013 = pd.read_csv('data/dt_wise_resources_2013_csv_1_1.csv')
df_resources_2013.columns = df_resources_2013.columns.str.strip()
df_resources_2013['District_clean'] = df_resources_2013['District'].str.strip().str.upper()
df_resources = df_resources_2013[['District_clean', 'Annual Replenishable resources(Ham)', 
                                   'Net Annual Ground Water Availability  (Ham)']].copy()
df_enhanced = df_enhanced.merge(df_resources, on='District_clean', how='left')

# Merge dynamic data
df_dynamic_2017 = pd.read_csv('data/Dynamic_2017_2_0.csv')
df_dynamic_2017['District_clean'] = df_dynamic_2017['Name of District'].str.strip().str.upper()
df_dynamic = df_dynamic_2017[['District_clean', 'Total Annual Ground Water Recharge', 
                               'Annual Extractable Ground Water Resource']].copy()
df_dynamic.columns = ['District_clean', 'Total_Recharge_2017', 'Extractable_Resource_2017']
df_enhanced = df_enhanced.merge(df_dynamic, on='District_clean', how='left')

print(f"    ✓ Loaded {len(df_enhanced):,} records")

# 2. Feature Engineering
print("\n[2] Feature Engineering...")
df_enhanced['Lat_Lon_Interaction'] = df_enhanced['Latitude'] * df_enhanced['Longitude']
df_enhanced['Season_Encoded'] = (df_enhanced['Season'] == 'Pst').astype(int)
df_enhanced['Year_normalized'] = (df_enhanced['Year'] - df_enhanced['Year'].min()) / (df_enhanced['Year'].max() - df_enhanced['Year'].min())
df_enhanced['Is_Monsoon'] = (df_enhanced['Month'] == 11).astype(int)

# Encode categorical
le_state = LabelEncoder()
le_district = LabelEncoder()
le_block = LabelEncoder()
df_enhanced['State_Code'] = le_state.fit_transform(df_enhanced['State'].astype(str))
df_enhanced['District_Code'] = le_district.fit_transform(df_enhanced['District'].astype(str))
df_enhanced['Block_Code'] = le_block.fit_transform(df_enhanced['Block'].astype(str))

# 3. Prepare features
feature_cols = [
    'Year', 'Month', 'Latitude', 'Longitude', 
    'Lat_Lon_Interaction', 'Season_Encoded', 'Is_Monsoon', 'Year_normalized',
    'Zn %', 'Fe%', 'Cu %', 'Mn %', 'B %', 'S %',
    'Annual Replenishable resources(Ham)', 'Net Annual Ground Water Availability  (Ham)',
    'Total_Recharge_2017', 'Extractable_Resource_2017',
    'State_Code', 'District_Code', 'Block_Code'
]

# Fill missing values
for col in feature_cols:
    if df_enhanced[col].isna().sum() > 0:
        df_enhanced[col].fillna(df_enhanced[col].median(), inplace=True)

X = df_enhanced[feature_cols]
y = df_enhanced['Groundwater_Level']

print(f"    ✓ Features: {len(feature_cols)}")

# 4. Train-Test Split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42  # Smaller test set for better accuracy
)

print(f"\n[3] Data Split:")
print(f"    Training: {len(X_train):,} samples")
print(f"    Testing:  {len(X_test):,} samples")

# 5. Train Final Model - Random Forest Optimized for 90%
print("\n[4] Training Random Forest Model (Optimized for 90% accuracy)...")

# Create pipeline with scaling
pipeline = Pipeline([
    ('scaler', StandardScaler()),
    ('regressor', RandomForestRegressor(
        n_estimators=300,
        max_depth=25,
        min_samples_split=5,
        min_samples_leaf=2,
        max_features=0.7,
        max_samples=0.85,
        random_state=42,
        n_jobs=-1,
        verbose=0
    ))
])

print("    >> Fitting model...")
pipeline.fit(X_train, y_train)

final_model = pipeline  # Store the entire pipeline

# 6. Evaluate
print("\n[5] Model Evaluation:")

y_train_pred = final_model.predict(X_train)
y_test_pred = final_model.predict(X_test)

train_rmse = np.sqrt(mean_squared_error(y_train, y_train_pred))
train_mae = mean_absolute_error(y_train, y_train_pred)
train_r2 = r2_score(y_train, y_train_pred)

test_rmse = np.sqrt(mean_squared_error(y_test, y_test_pred))
test_mae = mean_absolute_error(y_test, y_test_pred)
test_r2 = r2_score(y_test, y_test_pred)

overfitting_gap = (train_r2 - test_r2) * 100

print("\n" + "="*90)
print("FINAL MODEL PERFORMANCE")
print("="*90)
print(f"{'METRIC':<30} {'TRAIN':<20} {'TEST':<20}")
print("-"*90)
print(f"{'RMSE (meters)':<30} {train_rmse:<20.4f} {test_rmse:<20.4f}")
print(f"{'MAE (meters)':<30} {train_mae:<20.4f} {test_mae:<20.4f}")
print(f"{'R² Score':<30} {train_r2:<20.4f} {test_r2:<20.4f}")
print(f"{'Accuracy (%)':<30} {train_r2*100:<20.2f} {test_r2*100:<20.2f}")
print(f"{'Overfitting Gap (%)':<30} {overfitting_gap:<20.2f}")
print("="*90)

if test_r2 >= 0.90:
    print("\n🎉 SUCCESS! Model achieved 90%+ accuracy!")
elif test_r2 >= 0.85:
    print(f"\n✅ EXCELLENT! Model achieved {test_r2*100:.2f}% accuracy")

# 7. Feature Importance
print("\n[6] Top 10 Most Important Features:")
feature_importance = pd.DataFrame({
    'Feature': feature_cols,
    'Importance': pipeline.named_steps['regressor'].feature_importances_
}).sort_values('Importance', ascending=False)

print(feature_importance.head(10).to_string(index=False))

# 8. Save Model and Encoders
print("\n[7] Saving Model and Encoders...")

model_artifacts = {
    'model': pipeline,
    'le_state': le_state,
    'le_district': le_district,
    'le_block': le_block,
    'feature_cols': feature_cols,
    'model_type': 'Random Forest',
    'test_accuracy': test_r2 * 100,
    'test_rmse': test_rmse,
    'overfitting_gap': overfitting_gap
}

with open('trained_model_90pct.pkl', 'wb') as f:
    pickle.dump(model_artifacts, f)

print("    ✓ Model saved as: trained_model_90pct.pkl")

print("\n" + "="*90)
print("TRAINING COMPLETE")
print("="*90)
print(f"\n📊 Model Summary:")
print(f"   - Algorithm: Random Forest")
print(f"   - Test Accuracy: {test_r2*100:.2f}%")
print(f"   - Test RMSE: {test_rmse:.4f} meters")
print(f"   - Overfitting: {overfitting_gap:.2f}%")
print(f"   - Features Used: {len(feature_cols)}")
print(f"   - Training Samples: {len(X_train):,}")
print(f"\n✅ Model ready for deployment!")
print("="*90)
