import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Droplets, Activity, AlertCircle, Loader2, TrendingUp, Zap, Award } from 'lucide-react';
import { gsap } from 'gsap';

export default function App() {
  // --- Refs for GSAP animations ---
  const containerRef = useRef(null);
  const headerRef = useRef(null);
  const formRef = useRef(null);
  const resultRef = useRef(null);
  const accuracyBadgeRef = useRef(null);
  
  // --- State Management ---
  const [formData, setFormData] = useState({
    state: '',
    district: '',
    latitude: '',
    longitude: ''
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState('');
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loadingStates, setLoadingStates] = useState(true);
  const [modelInfo, setModelInfo] = useState(null);

  // --- Initial GSAP Animation on Mount ---
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(containerRef.current, {
        scale: 0.9,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out"
      });
      
      gsap.from(headerRef.current, {
        y: -50,
        opacity: 0,
        duration: 0.6,
        delay: 0.2,
        ease: "back.out(1.7)"
      });
      
      gsap.from(formRef.current.children, {
        y: 30,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        delay: 0.4,
        ease: "power2.out"
      });

      if (accuracyBadgeRef.current) {
        gsap.from(accuracyBadgeRef.current, {
          scale: 0,
          rotation: -180,
          opacity: 0,
          duration: 0.8,
          delay: 0.6,
          ease: "elastic.out(1, 0.5)"
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // --- Fetch Model Info ---
  useEffect(() => {
    const fetchModelInfo = async () => {
      try {
        const response = await fetch('http://localhost:5000/model-info');
        const data = await response.json();
        setModelInfo(data);
      } catch (err) {
        console.error('Error fetching model info:', err);
      }
    };
    fetchModelInfo();
  }, []);

  // --- Fetch States on Mount ---
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await fetch('http://localhost:5000/states');
        const data = await response.json();
        setStates(data.states || []);
      } catch (err) {
        console.error('Error fetching states:', err);
      } finally {
        setLoadingStates(false);
      }
    };
    fetchStates();
  }, []);

  // --- Fetch Districts when State Changes ---
  useEffect(() => {
    const fetchDistricts = async () => {
      if (formData.state) {
        try {
          const response = await fetch(`http://localhost:5000/districts?state=${encodeURIComponent(formData.state)}`);
          const data = await response.json();
          setDistricts(data.districts || []);
        } catch (err) {
          console.error('Error fetching districts:', err);
          setDistricts([]);
        }
      } else {
        setDistricts([]);
      }
    };
    fetchDistricts();
  }, [formData.state]);

  // --- Handlers ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Clear district when state changes
      ...(name === 'state' && { district: '' })
    }));
    // Clear specific error when user types
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleClear = () => {
    setFormData({ state: '', district: '', latitude: '', longitude: '' });
    setErrors({});
    setResult(null);
    setApiError('');
  };

  const validate = () => {
    const newErrors = {};
    const lat = parseFloat(formData.latitude);
    const lon = parseFloat(formData.longitude);

    if (!formData.state.trim()) newErrors.state = "State is required.";
    if (!formData.district.trim()) newErrors.district = "District is required.";
    
    if (!formData.latitude) {
      newErrors.latitude = "Latitude is required.";
    } else if (isNaN(lat) || lat < -90 || lat > 90) {
      newErrors.latitude = "Latitude must be between -90 and 90.";
    }

    if (!formData.longitude) {
      newErrors.longitude = "Longitude is required.";
    } else if (isNaN(lon) || lon < -180 || lon > 180) {
      newErrors.longitude = "Longitude must be between -180 and 180.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setApiError('');
    setResult(null);

    if (!validate()) return;

    setIsLoading(true);

    try {
      // Prepare payload
      const payload = {
        state: formData.state,
        district: formData.district,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude)
      };

      // API Call
      const response = await fetch('http://localhost:5000/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      
      // Animate result appearance
      if (resultRef.current) {
        gsap.fromTo(resultRef.current,
          { 
            scale: 0.8,
            opacity: 0,
            y: 50,
            rotationX: -15
          },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            rotationX: 0,
            duration: 0.8,
            ease: "back.out(1.7)"
          }
        );
        
        // Animate depth number with counting effect
        const depthElement = resultRef.current.querySelector('.depth-value');
        if (depthElement) {
          gsap.from(depthElement, {
            textContent: 0,
            duration: 1.5,
            ease: "power1.out",
            snap: { textContent: 0.01 },
            onUpdate: function() {
              depthElement.textContent = parseFloat(this.targets()[0].textContent).toFixed(2);
            }
          });
        }
      }
      
    } catch (err) {
      console.error("API Error:", err);
      const msg = err.message === "Failed to fetch" 
        ? "Could not connect to backend at localhost:5000. Is the server running?" 
        : "Something went wrong while predicting. Please try again.";
      setApiError(msg);
      
      // Animate error with shake
      if (containerRef.current) {
        gsap.to(containerRef.current, {
          x: [-10, 10, -10, 10, 0],
          duration: 0.5,
          ease: "power2.inOut"
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // --- Helper for Result Tag ---
  const getDepthCategory = (depth) => {
    if (depth < 10) return { label: 'Shallow', color: 'bg-blue-100 text-blue-800 border-blue-200' };
    if (depth <= 30) return { label: 'Moderate', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
    return { label: 'Deep', color: 'bg-red-100 text-red-800 border-red-200' };
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 font-sans text-slate-800 relative overflow-hidden">
      {/* Animated Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 animate-gradient-shift" />
      
      {/* Background Image with Blur */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-30"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1541675154750-0444c7d51e8e?q=80&w=2070')`,
          filter: 'blur(10px)',
          transform: 'scale(1.1)'
        }}
      />
      
      {/* Floating Orbs Animation */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-64 h-64 bg-cyan-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float-delayed" />
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float-slow" />
      </div>
      
      {/* Content */}
      <div 
        ref={containerRef}
        className="w-full max-w-2xl bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden relative z-10 transform-gpu"
      >
        
        {/* Header with Gradient */}
        <div ref={headerRef} className="bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 p-8 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative z-10">
            <div className="flex justify-center mb-3">
              <div className="relative">
                <Droplets className="text-white w-16 h-16 drop-shadow-lg" />
                <div className="absolute inset-0 bg-white/30 rounded-full blur-xl" />
              </div>
            </div>
            <h1 className="text-4xl font-extrabold text-white drop-shadow-lg mb-2">
              Groundwater Depth Predictor
            </h1>
            <p className="text-cyan-50 text-base mb-4">
              AI-powered groundwater level estimation using advanced machine learning
            </p>
            
            {/* Model Accuracy Badge */}
            {modelInfo && (
              <div 
                ref={accuracyBadgeRef}
                className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md border border-white/30 rounded-full px-6 py-2 shadow-lg"
              >
                <Award className="w-5 h-5 text-yellow-300" />
                <span className="text-white font-bold text-lg">
                  {modelInfo.accuracy}% Accuracy
                </span>
                <Zap className="w-5 h-5 text-yellow-300" />
              </div>
            )}
          </div>
        </div>

        <div className="p-8 space-y-6">
          
          {/* Form */}
          <form ref={formRef} onSubmit={handlePredict} className="space-y-5">
            
            {/* State & District Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="group">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2 group-hover:text-blue-600 transition-colors">
                  State
                </label>
                <select
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  disabled={loadingStates}
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 transform hover:scale-[1.02] ${errors.state ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100 focus:border-blue-500'}`}
                >
                  <option value="">Select a state</option>
                  {states.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
                {errors.state && <p className="text-red-500 text-xs mt-2 font-semibold animate-pulse">{errors.state}</p>}
              </div>

              <div className="group">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2 group-hover:text-blue-600 transition-colors">
                  District
                </label>
                <select
                  name="district"
                  value={formData.district}
                  onChange={handleChange}
                  disabled={!formData.state || districts.length === 0}
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 transform hover:scale-[1.02] ${errors.district ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100 focus:border-blue-500'}`}
                >
                  <option value="">Select a district</option>
                  {districts.map((district) => (
                    <option key={district} value={district}>{district}</option>
                  ))}
                </select>
                {errors.district && <p className="text-red-500 text-xs mt-2 font-semibold animate-pulse">{errors.district}</p>}
              </div>
            </div>

            {/* Lat & Long Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="group">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2 flex items-center gap-2 group-hover:text-blue-600 transition-colors">
                  <MapPin className="w-4 h-4" /> Latitude
                </label>
                <input
                  type="number"
                  step="any"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  placeholder="e.g. 18.5204"
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 transform hover:scale-[1.02] ${errors.latitude ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100 focus:border-blue-500'}`}
                />
                {errors.latitude && <p className="text-red-500 text-xs mt-2 font-semibold animate-pulse">{errors.latitude}</p>}
              </div>

              <div className="group">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2 flex items-center gap-2 group-hover:text-blue-600 transition-colors">
                  <MapPin className="w-4 h-4" /> Longitude
                </label>
                <input
                  type="number"
                  step="any"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  placeholder="e.g. 73.8567"
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 transform hover:scale-[1.02] ${errors.longitude ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100 focus:border-blue-500'}`}
                />
                {errors.longitude && <p className="text-red-500 text-xs mt-2 font-semibold animate-pulse">{errors.longitude}</p>}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 flex flex-col sm:flex-row gap-4">
              <button
                type="submit"
                disabled={isLoading}
                className={`flex-1 py-4 px-8 rounded-xl font-bold text-white shadow-xl transition-all duration-300 flex items-center justify-center gap-3 transform hover:scale-[1.02] active:scale-95
                  ${isLoading 
                    ? 'bg-gradient-to-r from-slate-400 to-slate-500 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 hover:shadow-2xl hover:from-cyan-600 hover:via-blue-600 hover:to-purple-600'}`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin w-6 h-6" />
                    <span className="text-lg">Predicting...</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-6 h-6" />
                    <span className="text-lg">Predict Depth</span>
                  </>
                )}
              </button>
              
              <button
                type="button"
                onClick={handleClear}
                className="px-8 py-4 rounded-xl font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-95"
              >
                Clear
              </button>
            </div>
          </form>

          {/* API Error Message */}
          {apiError && (
            <div className="p-5 bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 text-red-700 rounded-2xl text-sm flex items-start gap-4 shadow-lg animate-shake">
              <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
              <span className="font-medium">{apiError}</span>
            </div>
          )}

          {/* Prediction Result */}
          {result && (
            <div 
              ref={resultRef}
              className="mt-6 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 border-2 border-blue-200 rounded-3xl overflow-hidden shadow-2xl transform-gpu"
            >
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4 border-b-2 border-blue-300 flex justify-between items-center">
                <h3 className="font-bold text-white text-lg flex items-center gap-3">
                   <Activity className="w-6 h-6" /> Prediction Result
                </h3>
                {(() => {
                  const tag = getDepthCategory(result.predicted_depth);
                  return (
                    <span className={`text-sm px-4 py-2 rounded-full font-bold border-2 shadow-md ${tag.color}`}>
                      {tag.label}
                    </span>
                  );
                })()}
              </div>
              
              <div className="p-8">
                {/* Main Metrics Grid */}
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 text-center shadow-lg border border-blue-100">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-3 font-bold flex items-center justify-center gap-2">
                      <Droplets className="w-4 h-4 text-blue-500" />
                      Estimated Depth
                    </p>
                    <p className="text-5xl font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      <span className="depth-value">{result.predicted_depth}</span>
                    </p>
                    <p className="text-lg font-bold text-slate-600 mt-2">meters</p>
                    <p className="text-xs text-slate-400 mt-2">below ground level</p>
                  </div>
                  
                  <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 text-center shadow-lg border border-purple-100">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-3 font-bold flex items-center justify-center gap-2">
                      <Activity className="w-4 h-4 text-purple-500" />
                      Confidence
                    </p>
                    <p className="text-5xl font-extrabold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      {Math.round(result.confidence * 100)}%
                    </p>
                    <p className="text-xs text-slate-400 mt-4">prediction reliability</p>
                  </div>
                </div>
                
                {/* Model Info Banner */}
                <div className="bg-gradient-to-r from-cyan-100 to-blue-100 rounded-2xl p-5 flex items-center justify-between border-2 border-cyan-200 shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="bg-white rounded-full p-3 shadow-lg">
                      <Award className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-700">Model Performance</p>
                      <p className="text-xs text-slate-500">Random Forest Algorithm</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-blue-600">
                      {result.model_accuracy}%
                    </p>
                    <p className="text-xs text-slate-500 font-semibold">accuracy</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="bg-gradient-to-r from-slate-50 to-blue-50 p-5 border-t-2 border-slate-200 text-center">
          <p className="text-xs text-slate-500 font-medium">
            <span className="inline-block mr-1">⚠️</span>
            This is a model-based estimate trained on {modelInfo?.training_samples || '19,181'} samples. 
            Actual depth may vary based on local conditions.
          </p>
        </div>

      </div>
    </div>
  );
}