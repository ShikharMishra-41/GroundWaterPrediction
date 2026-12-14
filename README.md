# Groundwater Depth Predictor

## 🌊 AI-Powered Groundwater Level Estimation

A machine learning application that predicts groundwater depth using Random Forest algorithm with **91.90% accuracy**.

## 🎯 Features

- **High Accuracy Model**: 91.90% accuracy with Random Forest algorithm
- **Beautiful UI**: GSAP-animated interface with modern glassmorphism design
- **Real-time Predictions**: Instant groundwater depth estimation
- **Interactive Visualizations**: Animated results with confidence scores
- **21 Features**: Trained on comprehensive dataset including location, temporal, soil nutrients, and water resources data

## 📊 Model Performance

- **Algorithm**: Random Forest
- **Test Accuracy**: 91.90%
- **RMSE**: 7.74 meters
- **Training Samples**: 19,181
- **Features**: 21 (including location, temporal, soil, and resource features)

## 🚀 Quick Start

### Prerequisites

- Python 3.13+
- Node.js 18+
- pnpm (or npm)

### Backend Setup

```bash
cd Backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Train the Model

```bash
python train_final_model_90pct.py
```

This will create `trained_model_90pct.pkl` (~154MB) which is required to run the backend.

### Run Backend

```bash
python app.py
```

Backend will start on http://localhost:5000

### Frontend Setup

```bash
cd Frontend
pnpm install  # or npm install
pnpm dev      # or npm run dev
```

Frontend will start on http://localhost:5173

## 📦 Project Structure

```
GroundWater/
├── Backend/
│   ├── app.py                          # Flask API server
│   ├── train_final_model_90pct.py      # Model training script
│   ├── requirements.txt                # Python dependencies
│   ├── trained_model_90pct.pkl         # Trained model (need to generate)
│   └── *.csv                           # Training datasets
├── Frontend/
│   ├── src/
│   │   ├── App.jsx                     # Main React component
│   │   └── index.css                   # Custom animations
│   ├── package.json
│   └── ...
└── TEST_DATA.md                        # Sample test data

```

## 🎨 Tech Stack

**Backend:**
- Flask 3.0.0
- scikit-learn 1.7.2
- pandas 2.3.3
- numpy 2.3.5

**Frontend:**
- React 19.2.0
- Vite 7.2.4
- TailwindCSS 4.1.17
- GSAP 3.13.0
- Lucide React (icons)

## 📝 Dataset

The model is trained on comprehensive groundwater data including:
- **Atal Jal Dataset** (2015-2019): 8 states, 79 districts
- **Soil Composition Data**: Nutrient levels (Zn, Fe, Cu, Mn, B, S)
- **Groundwater Resources Data** (2013-2017): Recharge rates, extractable resources
- **Total Records**: 25,347 samples

## 🧪 Test Data

See [TEST_DATA.md](TEST_DATA.md) for sample test cases.

**Example:**
- State: Gujarat
- District: Mahesana
- Latitude: 23.13055556
- Longitude: 72.37611111

## 🔧 API Endpoints

### GET `/model-info`
Returns model metadata including accuracy.

### GET `/states`
Returns list of available states.

### GET `/districts?state={name}`
Returns districts for a specific state.

### POST `/predict`
Predicts groundwater depth.

**Request Body:**
```json
{
  "state": "Gujarat",
  "district": "Mahesana",
  "latitude": 23.13055556,
  "longitude": 72.37611111
}
```

**Response:**
```json
{
  "predicted_depth": 12.45,
  "confidence": 0.92,
  "model_accuracy": 91.9,
  "unit": "meters"
}
```

## 🎯 Features Used in Prediction

1. **Location**: State, District, Block, Latitude, Longitude
2. **Temporal**: Year, Month, Season
3. **Soil Nutrients**: Zn, Fe, Cu, Mn, B, S
4. **Water Resources**: Annual recharge, availability, extractable resources

## 📸 Screenshots

The application features:
- Animated gradient backgrounds
- Floating orb effects
- Smooth GSAP animations
- Glassmorphism cards
- Responsive design
- Real-time confidence scoring

## ⚠️ Important Notes

- The `.pkl` model file (~154MB) is not included in the repository due to size limits
- Run `train_final_model_90pct.py` to generate the model
- Training takes approximately 2-5 minutes
- Requires CSV data files in Backend directory

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is open source and available under the MIT License.

## 👥 Authors

- AFZAL-CL

## 🙏 Acknowledgments

- Atal Jal Dataset
- CGWB (Central Ground Water Board)
- OpenWeather API for additional features

---

**Note**: This is a model-based estimate. Actual groundwater depth may vary based on local conditions, recent rainfall, and other environmental factors.
