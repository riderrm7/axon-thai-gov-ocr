# Overview

This is a Thai Government Documents OCR Web Application that uses AI-powered agents to extract and verify text from government documents with high accuracy. The system employs a multi-agent architecture with an Orchestrator managing Extractor and Verifier agents that iteratively process documents until achieving ≥90% accuracy.

The application processes PDF, PNG, and JPG files containing Thai text and numerals (including Thai digits ๐-๙), converting them to structured Markdown while preserving the original document formatting and layout.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system following Material Design principles
- **State Management**: TanStack Query for server state and React hooks for local state
- **Routing**: Wouter for lightweight client-side routing

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ESM modules
- **File Upload**: Multer middleware for handling document uploads
- **Storage**: In-memory storage with interface for future database integration
- **OCR Processing**: Multi-agent system with OpenAI GPT-4 Vision API

## Multi-Agent OCR System
- **Orchestrator**: Coordinates processing rounds and manages the extraction workflow
- **Extractor Agent**: Uses OpenAI Vision API to extract text from documents with Thai language optimization
- **Verifier Agent**: Analyzes extraction quality and provides improvement suggestions
- **Auto-Tuning**: Iterative refinement process that continues until 90% accuracy threshold is met

## Data Processing Flow
1. Document upload and validation (PDF/PNG/JPG, max 10MB)
2. Multi-round processing with real-time status updates
3. Accuracy measurement and auto-tuning suggestions
4. Final Markdown output with preserved document structure

## Design System
- **Color Scheme**: Professional blue-based palette with light/dark mode support
- **Typography**: Inter for UI text, JetBrains Mono for technical displays
- **Components**: Custom accuracy meters, agent status cards, and processing progress indicators
- **Theme**: Utility-focused design emphasizing trust, clarity, and efficiency for government document processing

# External Dependencies

## Core Services
- **OpenAI API**: GPT-4 Vision model for document text extraction and verification
- **Neon Database**: PostgreSQL database service (configured but using in-memory storage currently)

## Frontend Libraries
- **UI Components**: Radix UI primitives (@radix-ui/*) for accessible component foundation
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **File Handling**: react-dropzone for drag-and-drop file uploads
- **State Management**: TanStack React Query for server state caching and synchronization

## Backend Dependencies
- **Database ORM**: Drizzle ORM with PostgreSQL adapter and Zod schema validation
- **File Processing**: Multer for multipart form data handling
- **Session Management**: connect-pg-simple for PostgreSQL session storage

## Development Tools
- **Build System**: Vite with React plugin and TypeScript support
- **Code Quality**: TypeScript compiler with strict mode enabled
- **Development**: Replit-specific plugins for runtime error handling and debugging