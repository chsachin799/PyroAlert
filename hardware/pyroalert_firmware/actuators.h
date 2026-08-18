#ifndef ACTUATORS_H
#define ACTUATORS_H

#include <Arduino.h>

extern bool ledState;   // Exposed so main .ino can read current LED state

void initActuators();
void activateSprinkler(bool state);
void activateVentilation(bool state);
void activatePowerCut(bool state);
void activateAllRelays(bool state);
void soundBuzzer(int beeps, int duration_ms);
void setStatusLED(bool state);
void setGreenLED(bool state);
void setRedLED(bool state);
void setServoAngle(int angle);
void initLCD();
void updateLCD(float temp, float hum, int smoke, int air, bool flame);
String getActuatorStatus();

#endif // ACTUATORS_H
