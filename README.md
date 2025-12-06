# Fair Trade - Fantasy Trade Analyzer

## Application Description

**Fair Trade** is a web application designed to help fantasy football players make informed trading decisions. The application allows users to compare NFL players, analyze trade fairness, track their trade history, and manage their fantasy team roster. Using data from the Sleeper API, users can search for players, view player statistics, and determine whether a proposed trade is fair based on player performance data.

### Key Features
- **Player Search & Comparison**: Search for NFL players and compare their statistics side-by-side
- **Trade Analysis**: Analyze proposed trades to determine fairness
- **Trade History**: Track and manage your past trades
- **User Profile & Roster Management**: Build and manage your fantasy team roster
- **Player Statistics Visualization**: View player performance data through interactive graphs

## Contributors

| Name | GitHub Username |
|------|----------------|
| Sohan Bekkam | sbekkam07 |
| Team Member 2 | [Add GitHub username] |
| Team Member 3 | [Add GitHub username] |
| Team Member 4 | [Add GitHub username] |
| Team Member 5 | [Add GitHub username] |

## Technology Stack

| Technology | Purpose |
|------------|---------|
| **Node.js** | JavaScript runtime environment |
| **Express.js** | Web application framework |
| **PostgreSQL** | Relational database |
| **Handlebars (hbs)** | Templating engine for views |
| **Docker** | Containerization platform |
| **pg-promise** | PostgreSQL interface for Node.js |
| **bcrypt.js** | Password hashing |
| **express-session** | Session management |
| **Axios** | HTTP client for API requests |
| **Chart.js** | Data visualization library |
| **Sleeper API** | NFL player data source |

## Prerequisites

Before running the application, ensure you have the following installed:

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Docker** and **Docker Compose** - [Download here](https://www.docker.com/products/docker-desktop)
- **Git** - [Download here](https://git-scm.com/)

## How to Run the Application Locally

### 1. Clone the Repository
```bash
git clone https://github.com/CU-CSCI3308-Fall2025/group-project-EvanSu123a.git
cd group-project-EvanSu123a
```

### 2. Set Up Environment Variables
Create a `.env` file in the root directory with the following variables:
```env
POSTGRES_USER=your_db_username
POSTGRES_PASSWORD=your_db_password
POSTGRES_DB=your_db_name
HOST=db
SESSION_SECRET=your_session_secret
```

### 3. Start the Application with Docker
```bash
docker-compose up
```

This command will:
- Build and start the PostgreSQL database container
- Build and start the Node.js web application container
- Initialize the database with the required tables
- Populate the players table with NFL player data from the Sleeper API

### 4. Access the Application
Once the containers are running, open your browser and navigate to:
```
http://localhost:3000/login
```

### 5. Stopping the Application
To stop the application, press `Ctrl+C` in the terminal or run:
```bash
docker-compose down
```

To remove all data (including the database volume):
```bash
docker-compose down -v
```

## How to Run Tests

The application uses **Chai** and **Chai-HTTP** for testing. Test files are located in `ProjectSourceCode/test/`.

### 1. Install Dependencies
```bash
npm install
```

### 2. Install Test Dependencies
```bash
npm install chai chai-http mocha --save-dev
```

### 3. Run Tests
Run the tests using Mocha:
```bash
npx mocha ProjectSourceCode/test/server.spec.js
```

**Note**: Ensure the database is running before executing tests, as some tests may require database connectivity. Start the Docker containers first with `docker-compose up` if needed.

## Deployed Application

The application is deployed and accessible at:

🔗 **[https://fair-trade.onrender.com/login/](https://fair-trade.onrender.com/login/)**
