# ĀCHĀRA 2.0

### Voice-First AI Learning Companion

Developed by Mitra Technologies.

ĀCHĀRA is an AI-powered learning and productivity
platform designed for students.

## Features

- Voice-first AI Copilot
- Multilingual learning
- AI-generated study content
- Interactive 3D Laboratory
- Focus sessions and routine management
- Collaborative meeting rooms
- Green ĀCHĀRA initiative

## Run using Docker

### Requirements

- Docker Desktop for Windows or macOS
- Docker Engine and Compose for Linux
- Internet connection

Download or clone this repository.
Open a terminal inside the project folder.

Run:

    docker compose -f docker-compose.yml up --build -d

Open the application:

http://localhost:8080

On Linux, use sudo if Docker requires it.

## Check container status

    docker compose -f docker-compose.yml ps

## Stop the application

    docker compose -f docker-compose.yml down

## API Configuration

The demo connects to our hosted Supabase backend.
Judges do not need to generate their own AI API keys.
Private API credentials are managed on the backend.

Hosted services and guest access must remain available
during evaluation.

Original music recordings are excluded from this
repository pending redistribution approval.

## Website

https://achara-edu.netlify.app

## Contact

achara.support@gmail.com

Built by Mitra Technologies.
