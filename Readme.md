# Automated Spatial Ops & AI Content Engine

A full-stack web application for monitoring hardware modules, recording maintenance activity, detecting at-risk devices, and generating AI-powered maintenance summaries for building managers.

This project was built with a **React + Vite frontend**, **Node.js + Express backend**, and **PostgreSQL database**. It supports role-based access for **Managers** and **Technicians**, secure authentication with JWT, password reset flow, module risk evaluation, maintenance logging, and AI-generated status summaries.

---

## Project Overview

The **Automated Spatial Ops & AI Content Engine** helps organizations manage physical display or hardware modules installed across locations.

Each module can be tracked, checked, and updated through maintenance logs. Based on the latest maintenance data and service history, the system automatically determines whether a module is:

- **HEALTHY**
- **SERVICE_DUE**
- **URGENT**

When a new maintenance log is created, the backend can also generate an **AI summary** that explains the issue in simple language and suggests the next action for the building manager.

---

## Project Objectives

The main objectives of this project are:

### 1. Centralize module management
Provide one system where users can create, view, edit, and monitor modules installed across different locations.

### 2. Track maintenance activity
Allow technicians and managers to record maintenance checks, hardware readings, and raw notes for each module.

### 3. Automatically detect risk
Reduce manual decision-making by using backend rules to determine whether a module is healthy, due for service, or urgent.

### 4. Generate AI-powered maintenance summaries
Convert technical maintenance data into short, manager-friendly summaries using AI.

### 5. Improve operational visibility
Give managers a dashboard to quickly understand total modules, risky modules, and recent maintenance activity.

### 6. Enforce role-based access
Ensure managers and technicians only access the features relevant to their responsibilities.

---

## Key Features

### Authentication & Security
- JWT-based login system
- Protected routes on frontend and backend
- Forgot password flow
- Reset password flow using email token
- Role-based authorization for Managers and Technicians

### Module Management
- Create modules
- Edit modules
- View all modules
- View single module details
- View at-risk modules only

### Maintenance Logging
- Create maintenance logs
- Save raw technician notes
- Store temperature, fan RPM, and error count snapshot
- Track maintenance status and check history

### AI Content Generation
- Generate AI summary after maintenance log creation
- Save summary in the database
- Return issue explanation, action guidance, priority label, and hashtag

### Dashboard & Monitoring
- Dashboard stats derived from module data
- Recent maintenance feed
- Risk-based module visibility
- Status badges for faster understanding

---

## User Roles

### Manager
A manager can:

- log in to the system
- view dashboard and all modules
- view at-risk modules
- view module details and maintenance history
- create new modules
- edit existing modules
- create maintenance logs
- view AI-generated summaries

### Technician
A technician can:

- log in to the system
- view dashboard and modules
- view at-risk modules
- view module details
- create maintenance logs
- view AI-generated summaries

A technician **cannot** create or edit modules.

---

## Module Status Logic

The backend derives module status automatically based on risk rules.

### HEALTHY
A module is healthy when there are no serious warning signs.

### SERVICE_DUE
A module becomes service due when:
- it has not been checked within the defined service window  
  **or**
- required maintenance timing indicates it should be reviewed

### URGENT
A module becomes urgent when:
- the error count reaches the urgent threshold  
  **or**
- critical hardware data indicates immediate attention is needed, such as fan RPM being `0`

### Current risk thresholds
- **Service Due After:** 30 days
- **Urgent Error Count Threshold:** 5
- **Urgent Fan RPM Value:** 0

---

## How the System Works

### 1. User logs in
The user authenticates with email and password. A JWT token is stored on the frontend and used for protected API calls.

### 2. Modules are loaded
The frontend fetches modules from the backend. The backend enriches them with derived risk information and current status.

### 3. Maintenance log is created
A manager or technician fills in:
- module
- maintenance status
- raw log
- temperature
- fan RPM
- error count snapshot

### 4. Backend updates module health
After a maintenance log is saved, the backend updates:
- `last_checked_at`
- `error_count`
- derived module `status`

### 5. AI summary is generated
If AI is configured, the backend sends maintenance context to Gemini and generates a short manager-facing summary.

### 6. AI content is stored
The generated summary is saved in the `ai_content` table and can be displayed later in the frontend.

---

## AI Summary Purpose

The AI summary is designed to turn technical maintenance data into simple operational language.

It helps managers understand:

- what problem was found
- how serious it is
- what action should be taken next

This makes maintenance data easier to use for decision-making without reading raw logs.

---

## Tech Stack

### Frontend
- React
- Vite
- React Router
- Axios
- TanStack React Query

### Backend
- Node.js
- Express.js
- PostgreSQL
- JWT
- bcrypt
- Nodemailer

### AI Integration
- Google Gemini API

---

## Database Design

The backend uses PostgreSQL with the following core tables:

### `users`
Stores system users, roles, and authentication data.

### `modules`
Stores each hardware/display module with:
- module code
- name
- location
- status
- last checked date
- error count

### `maintenance_logs`
Stores maintenance entries with:
- module reference
- raw maintenance log
- temperature
- fan RPM
- error count snapshot
- maintenance status
- checked by
- checked at

### `ai_content`
Stores generated AI summaries linked to maintenance logs.

### `password_reset_tokens`
Stores password reset tokens with expiry and usage status.

---

## Frontend Pages

The frontend includes these main pages:

- **Login Page**
- **Forgot Password Page**
- **Reset Password Page**
- **Dashboard Page**
- **Modules Page**
- **At-Risk Modules Page**
- **Module Detail Page**
- **Create Module Page**
- **Edit Module Page**
- **Maintenance Feed Page**
- **Not Found Page**

---

## API Modules

The backend is organized around these main API areas:

### Auth
- login
- get current user
- forgot password
- reset password

### Modules
- get all modules
- get at-risk modules
- get module by id
- create module
- update module

### Maintenance Logs
- create maintenance log
- get all maintenance logs
- get maintenance log by id

### AI Content
- get AI content by maintenance log id

### Face Detection
- Concept:

A technician stands in front of a camera attached to the module.

Flow:
-camera captures face image
-face detection service identifies technician
-system verifies technician identity
-module login/session starts automatically
-maintenance log can be created without manual password entry