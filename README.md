# BattleTanks - Setup y Ejecución

## Requisitos Previos
- .NET 8.0 SDK
- Node.js v18+
- PostgreSQL
- Docker (opcional, para MQTT)

## Configuración Inicial

### 1. Base de Datos
```bash
createdb battletanks
```

### 2. Backend
```bash
cd BattleTanks-Backend
dotnet restore
dotnet ef database update
dotnet run
```
Backend disponible en: `http://localhost:5000`

### 3. Frontend
```bash
cd BattleTanks-Frontend
npm install
npm start
```
Frontend disponible en: `http://localhost:4200`

### 4. Broker MQTT (Opcional)
```bash
docker-compose up -d
```
Dashboard MQTT: `http://localhost:18083` (admin/public)

## Comandos Rápidos

**Iniciar todo:**
```bash
# Terminal 1 - MQTT
docker-compose up -d

# Terminal 2 - Backend
cd BattleTanks-Backend && dotnet run

# Terminal 3 - Frontend
cd BattleTanks-Frontend && npm start
```

**Detener:**
```bash
docker-compose down  # Detener MQTT
# Ctrl+C en terminales de Backend y Frontend
```
