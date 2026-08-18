import pandas as pd
import numpy as np
import os
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score

def train_model():
    data_path = 'd:/vth sem project/PyroAlert/backend/data/fire_dataset.csv'
    if not os.path.exists(data_path):
        print(f"Dataset not found at {data_path}. Please generate it first.")
        return

    df = pd.read_csv(data_path)

    # Encode labels to numeric (0=SAFE,1=MODERATE,2=HIGH,3=CRITICAL)
    label_mapping = {'SAFE': 0, 'MODERATE': 1, 'HIGH': 2, 'CRITICAL': 3}
    df['risk_label_encoded'] = df['risk_label'].map(label_mapping)

    X = df[['temp', 'humidity', 'smoke_ppm', 'air_quality_ppm', 'flame']]
    y = df['risk_label_encoded']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Train RandomForestClassifier
    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    clf.fit(X_train_scaled, y_train)

    y_pred = clf.predict(X_test_scaled)
    print("Model Evaluation:")
    print("Accuracy:", accuracy_score(y_test, y_pred))
    print("Classification Report:")
    print(classification_report(y_test, y_pred, target_names=['SAFE', 'MODERATE', 'HIGH', 'CRITICAL']))

    print("Feature Importances:")
    for name, importance in zip(X.columns, clf.feature_importances_):
        print(f"{name}: {importance:.4f}")

    # Save model and scaler
    os.makedirs('d:/vth sem project/PyroAlert/backend/models', exist_ok=True)
    joblib.dump(clf, 'd:/vth sem project/PyroAlert/backend/models/fire_model.pkl')
    joblib.dump(scaler, 'd:/vth sem project/PyroAlert/backend/models/scaler.pkl')
    print("Model and scaler saved to models/")

if __name__ == '__main__':
    train_model()
