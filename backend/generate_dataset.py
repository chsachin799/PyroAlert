import pandas as pd
import numpy as np
import os

def generate_dataset(num_samples=3000):
    np.random.seed(42)
    
    # 60% SAFE, 20% MODERATE, 12% HIGH, 8% CRITICAL
    n_safe = int(num_samples * 0.60)
    n_mod = int(num_samples * 0.20)
    n_high = int(num_samples * 0.12)
    n_crit = num_samples - n_safe - n_mod - n_high

    data = []

    # Generate SAFE
    for _ in range(n_safe):
        temp = np.random.normal(25, 5)
        temp = np.clip(temp, 15, 34.9)
        hum = np.random.normal(60, 10)
        hum = np.clip(hum, 40, 80)
        smoke = np.random.normal(50, 15)
        smoke = np.clip(smoke, 0, 99.9)
        aq = np.random.normal(100, 20)
        aq = np.clip(aq, 0, 149.9)
        flame = 0
        data.append([temp, hum, smoke, aq, flame, 'SAFE'])

    # Generate MODERATE
    for _ in range(n_mod):
        # Trigger condition: temp 35-45 OR smoke 100-250 OR air_quality 150-250
        choice = np.random.choice([0, 1, 2])
        temp = np.random.normal(25, 5)
        hum = np.random.normal(50, 15)
        smoke = np.random.normal(50, 15)
        aq = np.random.normal(100, 20)
        
        if choice == 0:
            temp = np.random.uniform(35, 45)
        elif choice == 1:
            smoke = np.random.uniform(100, 250)
        else:
            aq = np.random.uniform(150, 250)
            
        flame = 0
        data.append([temp, hum, smoke, aq, flame, 'MODERATE'])

    # Generate HIGH
    for _ in range(n_high):
        # Trigger condition: temp 45-60 OR smoke 250-400 OR air_quality 250-350 OR flame=1
        choice = np.random.choice([0, 1, 2, 3])
        temp = np.random.normal(30, 8)
        hum = np.random.normal(45, 15)
        smoke = np.random.normal(150, 50)
        aq = np.random.normal(180, 40)
        flame = 0
        
        if choice == 0:
            temp = np.random.uniform(45, 60)
        elif choice == 1:
            smoke = np.random.uniform(250, 400)
        elif choice == 2:
            aq = np.random.uniform(250, 350)
        else:
            flame = 1
            smoke = np.random.uniform(100, 200) # Ensure it doesn't overlap with CRITICAL (flame=1 & smoke>200)
            
        data.append([temp, hum, smoke, aq, flame, 'HIGH'])

    # Generate CRITICAL
    for _ in range(n_crit):
        # Trigger condition: temp >60 OR smoke >400 OR air_quality >350 OR (flame=1 AND smoke>200)
        choice = np.random.choice([0, 1, 2, 3])
        temp = np.random.normal(40, 10)
        hum = np.random.normal(35, 15)
        smoke = np.random.normal(200, 50)
        aq = np.random.normal(250, 50)
        flame = 0
        
        if choice == 0:
            temp = np.random.uniform(60, 90)
        elif choice == 1:
            smoke = np.random.uniform(400, 600)
        elif choice == 2:
            aq = np.random.uniform(350, 500)
        else:
            flame = 1
            smoke = np.random.uniform(200, 400)
            
        data.append([temp, hum, smoke, aq, flame, 'CRITICAL'])

    # Shuffle
    df = pd.DataFrame(data, columns=['temp', 'humidity', 'smoke_ppm', 'air_quality_ppm', 'flame', 'risk_label'])
    df = df.sample(frac=1).reset_index(drop=True)

    # Add Gaussian noise
    df['temp'] += np.random.normal(0, 0.5, num_samples)
    df['humidity'] += np.random.normal(0, 1.0, num_samples)
    df['smoke_ppm'] += np.random.normal(0, 2.0, num_samples)
    df['air_quality_ppm'] += np.random.normal(0, 2.0, num_samples)
    
    # Clip values
    df['temp'] = df['temp'].clip(lower=-10)
    df['humidity'] = df['humidity'].clip(lower=0, upper=100)
    df['smoke_ppm'] = df['smoke_ppm'].clip(lower=0)
    df['air_quality_ppm'] = df['air_quality_ppm'].clip(lower=0)
    
    # Save
    os.makedirs(os.path.dirname('d:/vth sem project/PyroAlert/backend/data/fire_dataset.csv'), exist_ok=True)
    df.to_csv('d:/vth sem project/PyroAlert/backend/data/fire_dataset.csv', index=False)
    print("Dataset generated successfully at data/fire_dataset.csv")

if __name__ == '__main__':
    generate_dataset()
