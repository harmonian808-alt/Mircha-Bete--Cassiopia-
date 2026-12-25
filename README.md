# Mircha Bet – Fair Rent Checker

**Making Rental Prices More Transparent in Addis Ababa, Ethiopia**

## Project Overview

Mircha Bet is a rental property discovery and price transparency platform designed to help people find and compare houses, apartments, and condominiums in Addis Ababa, Ethiopia.

Finding affordable and reliable rental housing can be challenging because property information is scattered across different platforms, rental prices vary significantly, and comparing available properties is often time-consuming.

Mircha Bet addresses these challenges by organizing rental property information into one platform, allowing users to explore listings, compare rental prices, and make more informed housing decisions.

The platform also integrates AI-powered assistance to help users with rental-related questions and provides location-based features to make property discovery easier.

## Problem Statement

The rental housing market in Addis Ababa faces several challenges:

- Rental information is distributed across multiple websites and online platforms.
- Comparing rental prices across different neighbourhoods is difficult.
- Property advertisements may contain incomplete or inconsistent information.
- Renters spend significant time searching for suitable properties.
- Understanding whether a rental price is reasonable can be challenging.

Mircha Bet aims to reduce these challenges through centralized property information, rental price analysis, and accessible digital tools.

## Project Objectives

- Centralize rental property information in one platform.
- Help users discover houses, apartments, and condominiums.
- Provide search and filtering based on location, property type, and price.
- Improve rental price transparency through property comparison and analysis.
- Integrate AI assistance for rental-related questions.
- Make property locations easier to explore.
- Support more informed rental decisions.

## Key Features

### 1. Property Discovery

Browse available rental properties, including houses, apartments, and condominiums.

### 2. Search and Filtering

Find properties using available search criteria, including:

- Sub-city and neighbourhood.
- Property type.
- Number of bedrooms.
- Monthly rental price.

### 3. Property Details

Explore available property information, such as:

- Monthly rental price.
- Property type.
- Number of bedrooms.
- Property size.
- Location.
- Property photos.
- Original advertisement reference, when available.

### 4. Rental Price Transparency

Explore rental prices and compare available properties to better understand the rental market.

### 5. AI Rental Assistant

An AI-powered assistant using Google Gemini helps users ask rental-related questions and receive helpful responses.

### 6. Location and Navigation

Users can explore property locations and access Google Maps navigation when location information is available.

## Technology Stack

| Layer                   | Technologies                                  |
| ----------------------- | --------------------------------------------- |
| Frontend                | React, JavaScript, HTML, CSS                  |
| Backend                 | Python, FastAPI, Uvicorn                      |
| Database                | PostgreSQL                                    |
| Database ORM            | SQLAlchemy                                    |
| Database Migrations     | Alembic                                       |
| Artificial Intelligence | Google Gemini API                             |
| Containerization        | Docker, Docker Compose                        |
| Database Hosting        | Neon PostgreSQL (production, when configured) |
| Application Hosting     | Render (when configured)                      |

## System Architecture

The application follows a frontend-backend-database architecture.

1. **Frontend:** Provides the user interface for browsing, searching, and exploring rental properties.
2. **Backend:** Handles API requests, application logic, property information, and AI integration.
3. **Database:** Stores and manages rental property information.
4. **AI Service:** Integrates Google Gemini to provide rental-related assistance.
5. **Docker:** Provides containerized services for the backend and PostgreSQL database during local development.

## Project Structure

```text
Mircha-Bete--Cassiopia-/
│
├── frontend/
│   └── React frontend application
│
├── Backend/
│   └── Additional backend files
│
├── database/
│   ├── app/
│   │   └── FastAPI application
│   ├── client/
│   ├── data/
│   ├── db/
│   ├── migrations/
│   ├── photos/
│   ├── tests/
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── compose.yaml
│   ├── schema.sql
│   ├── seed.sql
│   └── START_HERE.md
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Git
- Docker Desktop
- Node.js and npm
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone -b develop --single-branch https://github.com/harmonian808-alt/Mircha-Bete--Cassiopia-.git
cd Mircha-Bete--Cassiopia-
```

### 2. Start the Backend and Database

Make sure Docker Desktop is running.

Navigate to the database directory:

```bash
cd database
```

Build and start the services:

```bash
docker compose up --build
```

Docker Compose starts the PostgreSQL database and backend API. The API container runs the configured database migrations and seed process.

### 3. Start the Frontend

Open a separate terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local development address displayed by Vite in the terminal.

## Data Management and Reliability

Mircha Bet focuses on organizing rental information in a consistent format.

The platform's data management approach includes:

- Organizing property information by location and property type.
- Recording monthly rental prices in Ethiopian Birr (ETB).
- Maintaining original advertisement references when available.
- Avoiding duplicate property records.
- Preserving available property photos.
- Encouraging verification of listing details against original advertisements.

## Security Considerations

- API keys and database credentials are stored in environment variables.
- Sensitive configuration files are excluded from version control.
- Database access is configured through the application's environment.
- User-facing property information should not expose private personal information.

## Future Improvements

Potential future improvements include:

- More comprehensive rental property coverage across Addis Ababa.
- Improved rental price prediction and market analytics.
- More accurate property location mapping.
- Advanced search and personalized property recommendations.
- Additional Amharic language support.
- Improved AI-powered rental insights.
- Enhanced data validation and listing verification.

## Project Vision

Mircha Bet aims to make the Addis Ababa rental market more transparent, accessible, and easier to navigate.

By bringing rental listings, price comparisons, location information, and AI-powered assistance together, the platform seeks to help renters make better-informed housing decisions.

---

**Mircha Bet – Making Rental Prices More Transparent.**
