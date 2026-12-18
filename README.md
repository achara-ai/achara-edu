# ĀCHĀRA

### Education with Purpose

Understand deeply. Explore freely. Grow meaningfully.

Developed by **Mitra Tech**

**Version:** 1.2.0

**Live Application:** https://achara-edu.netlify.app

## The Problem

Students use multiple disconnected applications for
learning, revision, time management and skill development.

This makes it difficult to maintain consistent study habits,
identify learning gaps and understand academic progress.

Teachers also need better interactive resources to explain
complex concepts effectively.

## Our Solution

ĀCHĀRA is an integrated educational platform that combines
academic learning, practical skills, intelligent assistance,
interactive exploration and personal discipline.

Our goal is to make education more connected, accessible,
interactive and meaningful.

## Features

### Learning
- Academic subjects and personalised learning.
- Python, SQL, cybersecurity and web development courses.
- AI-powered Copilot with multiple learning modes.
- Voice input and spoken explanations.
- Bhagavad Gita learning and reflection.

### Exploration
- Interactive virtual laboratories.
- 3D anatomical models.
- Physics, chemistry and computer science simulations.
- Interactive teaching Smartboard.

### Productivity
- Pomodoro, Deep Focus, Quick Session and Custom timers.
- Integrated study stopwatch with session saving.
- Daily routines and reminders.
- Focus history and study calendar.

### Growth
- Academic performance analysis.
- Study time and habit tracking.
- Learning achievements and experience points.
- Personalised learning guidance.

### Collaboration
- Online meetings.
- Teacher-oriented learning tools.
- Interactive visual explanations.

## How to Use ĀCHĀRA

1. Visit https://achara-edu.netlify.app.
2. Sign in and complete your profile.
3. Open Study to explore subjects and courses.
4. Ask Copilot for assistance when needed.
5. Explore scientific concepts in the Virtual Laboratory.
6. Organise your schedule using Routines.
7. Record your study time using the available timers.
8. Review your progress through the analysis pages.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| React and TypeScript | Application development |
| Vite | Development and production builds |
| Tailwind CSS | User interface |
| Supabase and PostgreSQL | Authentication and database |
| Edge Functions | Backend services |
| Sarvam AI | Voice assistance |
| Netlify | Web deployment |
| PWA | Installable web application |

## Local Development

Clone the repository:

    git clone https://github.com/achara-ai/achara-edu.git
    cd achara-edu

Install dependencies:

    npm ci

Create your local environment configuration using
.env.example and your own Supabase project.

Configure the required database migrations, authentication
and backend service credentials for your deployment.

Start the application:

    npm run dev

Check TypeScript:

    npx tsc --noEmit -p tsconfig.app.json

Build for production:

    npm run build

## Project Structure

    src/                  Application source code
    public/               Public assets and learning resources
    supabase/functions/   Backend services
    supabase/migrations/  Database migrations
    package.json          Project configuration
    vite.config.ts        Build configuration

## Privacy and Security

Private credentials must remain in local environment files
or secure server-side secret storage.

Never commit private API keys, service-role keys,
database passwords or personal user data.

AI-generated educational content may contain errors.
Important information should be independently verified.

Some features require external services, internet access
and appropriate browser permissions.

## Asset Attribution

Third-party assets remain subject to their respective
licences and attribution requirements.

See the relevant attribution files in the project.

## Our Vision

Education should go beyond memorisation.

ĀCHĀRA encourages understanding, curiosity, consistency
and meaningful personal growth.

**Built by Mitra Tech — Education with Purpose.**
