# SahaYatri Platform — Backend

A Spring Boot (Maven) backend for a **multi-disability accessibility transit + safety platform**,
serving Blind, Deaf, Mute, Physically Disabled, and Women Safety user groups.

---

## 🧱 Tech Stack

- Java 17+
- Spring Boot 3.3.x
- Spring Web (REST)
- Spring Security + JWT (jjwt)
- Spring Data JPA
- PostgreSQL (MySQL alternative provided)
- Maven
- Lombok

---

## 📁 Folder Structure

```
sahayatri-platform/
├── pom.xml
├── src/main/resources/application.properties
└── src/main/java/com/sahayatri/platform/
    ├── SahaYatriApplication.java
    ├── config/
    │   └── SecurityConfig.java
    ├── controller/
    │   ├── AuthController.java          → /auth/**
    │   ├── UserController.java          → /user/**
    │   ├── RouteController.java         → /routes/**
    │   ├── SOSController.java           → /sos/**
    │   ├── AccessibilityController.java → /features/**
    │   └── TransportController.java     → /transport/**
    ├── service/
    │   ├── AuthService.java
    │   ├── UserService.java
    │   ├── RouteService.java
    │   ├── SOSService.java
    │   ├── AccessibilityService.java
    │   └── TransportService.java
    ├── repository/
    │   ├── UserRepository.java
    │   ├── RouteRepository.java
    │   ├── SOSAlertRepository.java
    │   ├── PreferencesRepository.java
    │   └── StationRepository.java
    ├── model/
    │   ├── User.java
    │   ├── Role.java (enum)
    │   ├── Route.java
    │   ├── SOSAlert.java
    │   ├── Preferences.java
    │   └── Station.java
    ├── dto/
    │   ├── RegisterRequest.java / LoginRequest.java / AuthResponse.java
    │   ├── UserProfileResponse.java
    │   ├── RouteSearchRequest.java / RouteResponse.java
    │   ├── SOSRequest.java / SOSResponse.java
    │   ├── AccessibilityFeaturesResponse.java
    │   ├── LiveArrivalResponse.java / StopAlertResponse.java / StationResponse.java
    │   └── ApiErrorResponse.java
    ├── security/
    │   ├── JwtUtil.java
    │   ├── JwtAuthFilter.java
    │   └── CustomUserDetailsService.java
    └── exception/
        ├── GlobalExceptionHandler.java
        ├── ResourceNotFoundException.java
        ├── DuplicateResourceException.java
        └── InvalidCredentialsException.java
```

---

## ⚙️ Setup

### 1. Create the database (PostgreSQL)

```sql
CREATE DATABASE sahayatri_db;
```

### 2. Configure `application.properties`

Already provided at `src/main/resources/application.properties`. Update:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/sahayatri_db
spring.datasource.username=postgres
spring.datasource.password=postgres
```

> To use **MySQL** instead: uncomment the MySQL block in `application.properties`,
> uncomment the `mysql-connector-j` dependency in `pom.xml`, and comment out the
> PostgreSQL ones.

### 3. JWT Secret

`app.jwt.secret` is a Base64-encoded HMAC-SHA256 key. A default is provided for
development — **replace it with your own secret in production**.

### 4. Run

```bash
mvn spring-boot:run
```

The API will start on **http://localhost:8080**.

---

## 🔐 Authentication & Sessions

- JWT is returned on register/login and must be sent as:
  `Authorization: Bearer <token>`
- **Single active session**: each successful login/register generates a new token
  and overwrites the user's `activeToken` in the database. If an older token is
  used after a newer one has been issued, it is rejected (treated as unauthenticated).
- Roles map 1:1 to accessibility user types:
  `BLIND`, `DEAF`, `MUTE`, `PHYSICAL`, `WOMEN_SAFETY`.

---

## 📡 API Reference & Sample Payloads

### Auth

#### `POST /auth/register`

Request:
```json
{
  "name": "Asha Mehta",
  "email": "asha@example.com",
  "password": "secret123",
  "role": "BLIND",
  "trustedContact": "+91-9876543210",
  "phone": "+91-9123456780"
}
```

Response `201 Created`:
```json
{
  "userId": 1,
  "name": "Asha Mehta",
  "email": "asha@example.com",
  "role": "BLIND",
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer"
}
```

#### `POST /auth/login`

Request:
```json
{
  "email": "asha@example.com",
  "password": "secret123"
}
```

Response `200 OK`: same shape as register response.

---

### User

#### `GET /user/profile`
Header: `Authorization: Bearer <token>`

Response `200 OK`:
```json
{
  "id": 1,
  "name": "Asha Mehta",
  "email": "asha@example.com",
  "role": "BLIND",
  "trustedContact": "+91-9876543210",
  "phone": "+91-9123456780",
  "createdAt": "2026-06-14T10:15:30"
}
```

---

### Routes

#### `GET /routes/search?source=Andheri&destination=Bandra&wheelchairAccessible=true&stepFree=true&womenSafeMode=false`

Response `200 OK`:
```json
[
  {
    "id": 1,
    "source": "Andheri",
    "destination": "Bandra",
    "routeName": "Western Line Local",
    "estimatedTimeMinutes": 18,
    "distanceKm": 7.5,
    "wheelchairAccessible": true,
    "stepFree": true,
    "womenSafeRoute": true,
    "wellLit": true,
    "transportMode": "TRAIN"
  }
]
```

---

### SOS

#### `POST /sos/trigger`
Header: `Authorization: Bearer <token>`

Request:
```json
{
  "latitude": 19.0760,
  "longitude": 72.8777,
  "message": "Feeling unsafe near the station exit"
}
```

Response `201 Created`:
```json
{
  "alertId": 5,
  "userId": 1,
  "latitude": 19.0760,
  "longitude": 72.8777,
  "triggeredAt": "2026-06-14T21:42:10",
  "status": "ACTIVE",
  "trustedContactNotified": "+91-9876543210",
  "notificationStatus": "SENT_TO_+91-9876543210",
  "message": "Feeling unsafe near the station exit"
}
```

---

### Accessibility Features

#### `GET /features/{role}`

`role` ∈ `blind | deaf | mute | physical | women_safety`

Example: `GET /features/blind`
```json
{
  "role": "BLIND",
  "features": {
    "voiceNavigationEnabled": true,
    "voiceRouteInstructionsEnabled": true,
    "screenReaderOptimized": true,
    "highContrastEnabled": true
  },
  "quickTemplates": null
}
```

Example: `GET /features/mute`
```json
{
  "role": "MUTE",
  "features": {
    "quickCommunicationEnabled": true
  },
  "quickTemplates": [
    "I need help, please.",
    "I cannot speak. Please read this message.",
    "Please call my emergency contact.",
    "I need to get off at the next stop.",
    "Thank you for your help."
  ]
}
```

Example: `GET /features/women_safety`
```json
{
  "role": "WOMEN_SAFETY",
  "features": {
    "routeDeviationDetectionEnabled": true,
    "safeStopFinderEnabled": true,
    "liveLocationSharingEnabled": true,
    "sosQuickAccessEnabled": true
  },
  "quickTemplates": null
}
```

---

### Live Transport (mock)

#### `GET /transport/arrivals?station=Andheri`
```json
[
  { "stationName": "Andheri", "transportMode": "BUS", "routeName": "Route 24 - City Center", "etaMinutes": 4, "wheelchairAccessible": true },
  { "stationName": "Andheri", "transportMode": "METRO", "routeName": "Blue Line - Airport", "etaMinutes": 9, "wheelchairAccessible": true },
  { "stationName": "Andheri", "transportMode": "AUTO", "routeName": "Shared Auto Stand", "etaMinutes": 2, "wheelchairAccessible": false }
]
```

#### `GET /transport/alerts?station=Andheri`
```json
[
  { "stationName": "Andheri", "alertType": "PLATFORM_CHANGE", "message": "Platform changed from 2 to 4 for Blue Line - Airport", "severity": "MEDIUM" },
  { "stationName": "Andheri", "alertType": "DELAY", "message": "Route 24 - City Center delayed by approximately 5 minutes", "severity": "LOW" }
]
```

#### `GET /transport/stations/{id}`
```json
{
  "id": 1,
  "name": "Andheri Station",
  "latitude": 19.1197,
  "longitude": 72.8468,
  "wheelchairAccessible": true,
  "hasAudioAnnouncements": true,
  "hasTactilePaths": true,
  "safeStop": true
}
```

#### `GET /transport/stations/safe-stops`
Returns all stations flagged as safe stops for the Women Safety mode.

---

## ❗ Error Format

All errors follow a consistent shape:

```json
{
  "timestamp": "2026-06-14T21:45:00",
  "status": 401,
  "error": "Unauthorized",
  "message": "Invalid email or password",
  "path": "/auth/login",
  "validationErrors": null
}
```

Validation errors additionally populate `validationErrors` as a field → message map.

---

## 🗺️ Notes & Next Steps

- `Route` and `Station` tables are empty by default — seed them via SQL or an admin
  endpoint (not included) for `/routes/search` and `/transport/stations/**` to return data.
- SOS notifications and live transport data are **mocked** per the spec; swap in a
  real SMS/push provider and a GTFS-RT feed for production.
- Default `Preferences` are created per-role at registration time and can be extended
  with a `/user/preferences` CRUD API if needed.
