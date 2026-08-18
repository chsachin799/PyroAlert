import os
import joblib
import numpy as np
import shap

class FireRiskEngine:
    def __init__(self, model_dir='models'):
        self.model_path = os.path.join(model_dir, 'fire_model.pkl')
        self.scaler_path = os.path.join(model_dir, 'scaler.pkl')
        self.model = None
        self.scaler = None
        self.explainer = None
        self.feature_names = ['temp', 'humidity', 'smoke_ppm', 'air_quality_ppm', 'flame']
        self.feature_labels = {
            'temp': 'Temperature',
            'humidity': 'Humidity',
            'smoke_ppm': 'Smoke Level',
            'air_quality_ppm': 'Air Quality',
            'flame': 'Flame Sensor'
        }
        self._load_resources()

    def _load_resources(self):
        if os.path.exists(self.model_path) and os.path.exists(self.scaler_path):
            self.model = joblib.load(self.model_path)
            self.scaler = joblib.load(self.scaler_path)
            # Initialize SHAP TreeExplainer for Explainable AI (XAI)
            try:
                self.explainer = shap.TreeExplainer(self.model)
                print("XAI Engine (TreeSHAP) initialized successfully.")
            except Exception as e:
                print("SHAP Explainer initialization warning:", e)
            print("ML Model and Scaler loaded successfully.")
        else:
            print("Model/Scaler not found. Using Rule-Based fallback.")

    def predict(self, temp: float, humidity: float, smoke_ppm: int, air_quality_ppm: int, flame: bool) -> dict:
        features = np.array([[temp, humidity, smoke_ppm, air_quality_ppm, int(flame)]])
        
        if self.model is not None and self.scaler is not None:
            features_scaled = self.scaler.transform(features)
            probabilities = self.model.predict_proba(features_scaled)[0]
            
            # Weighted average risk score 0-100
            weights = np.array([15, 45, 75, 95])
            risk_score = float(np.sum(probabilities * weights))
            confidence = float(np.max(probabilities))
            
            # Explainable AI (XAI) Analysis
            xai_contributions = self._explain_prediction(features_scaled, features[0])
            xai_summary = self._generate_xai_summary(xai_contributions, risk_score)
            
        else:
            # Fallback Rule-Based Engine
            risk_score, confidence = self._rule_based_risk(temp, humidity, smoke_ppm, air_quality_ppm, flame)
            xai_contributions = self._default_feature_importance()
            xai_summary = "Rule-Based Risk Calculation."

        risk_level = self._get_risk_level(risk_score)
        
        return {
            "risk_score": round(risk_score, 1),
            "risk_level": risk_level,
            "confidence": round(confidence, 2),
            "xai_explanation": xai_summary,
            "feature_contributions": xai_contributions
        }

    def _explain_prediction(self, features_scaled, raw_features):
        contributions = {}
        if self.explainer is not None:
            try:
                shap_values = self.explainer.shap_values(features_scaled)
                # Handle SHAP output format differences between versions
                if isinstance(shap_values, list):
                    impact = np.abs(shap_values[2][0]) + np.abs(shap_values[3][0])
                elif len(shap_values.shape) == 3:
                    impact = np.abs(shap_values[0, :, 2]) + np.abs(shap_values[0, :, 3])
                else:
                    impact = np.abs(shap_values[0])
                
                total_impact = np.sum(impact) + 1e-6
                for i, name in enumerate(self.feature_names):
                    pct = float((impact[i] / total_impact) * 100)
                    contributions[name] = round(pct, 1)
            except Exception as e:
                print("SHAP calculation fallback:", e)
                contributions = self._default_feature_importance()
        else:
            contributions = self._default_feature_importance()

        return contributions

    def _generate_xai_summary(self, contributions, risk_score):
        if not contributions:
            return "Normal Environmental Baseline."
            
        sorted_factors = sorted(contributions.items(), key=lambda x: x[1], reverse=True)
        top1 = sorted_factors[0]
        top2 = sorted_factors[1]
        
        lbl1 = self.feature_labels.get(top1[0], top1[0])
        lbl2 = self.feature_labels.get(top2[0], top2[0])
        
        if risk_score > 60:
            return f"High risk driven primarily by {lbl1} ({top1[1]}% impact) & {lbl2} ({top2[1]}% impact)."
        elif risk_score > 30:
            return f"Moderate elevation noticed in {lbl1} ({top1[1]}% impact)."
        else:
            return f"Optimal conditions. Main influence: {lbl1} ({top1[1]}%)."

    def _default_feature_importance(self):
        return {'temp': 25.0, 'humidity': 10.0, 'smoke_ppm': 35.0, 'air_quality_ppm': 25.0, 'flame': 5.0}

    def _get_risk_level(self, score: float) -> str:
        if score < 31:
            return "SAFE"
        elif score < 61:
            return "MODERATE"
        elif score < 81:
            return "HIGH"
        else:
            return "CRITICAL"

    def _rule_based_risk(self, temp, humidity, smoke, air_quality, flame):
        score = 10.0
        if flame: score += 50.0
        if smoke > 100: score += (smoke - 100) * 0.15
        if temp > 35: score += (temp - 35) * 2.0
        if air_quality > 150: score += (air_quality - 150) * 0.10
        if humidity < 30: score += (30 - humidity) * 0.5
        return min(100.0, score), 0.90
