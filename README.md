# TripSync — Collaborative Travel Planning Platform

**Plan together. Travel better.**

| Name | Student ID |
|---|---|
| Almira Nayla Felisitha | 5025241014 |

## 1. Project Overview

TripSync is a web-based collaborative travel planning application that helps users organize and manage their trips in one centralized platform.

Users can create trips, invite travel companions, build shared itineraries, propose travel activities, and vote on suggestions. By combining shared itinerary editing with a proposal and voting system, TripSync allows group members to collaborate and make travel decisions more efficiently.

The application is designed for both individual and group travelers, providing a structured workspace for organizing travel plans and important documents.

## 2. Problem Statement

Planning a trip, especially with multiple people, often involves using different platforms such as messaging applications, spreadsheets, and document-sharing services.

This can lead to several problems:

- Travel information is scattered across multiple conversations and platforms.
- Group members may have difficulty agreeing on destinations and activities.
- Itinerary changes may not be communicated effectively.
- Important travel documents are stored in different locations.
- There is no centralized workspace for managing shared travel plans.

TripSync addresses these problems by providing a centralized platform where users can organize trips, collaborate on itineraries, propose activities, and make group decisions.

## 3. Project Objectives

The objectives of TripSync are:

1. Provide a centralized platform for creating and managing travel plans.
2. Enable users to collaborate on shared itineraries.
3. Provide a proposal and voting mechanism for group travel decisions.
4. Allow users to upload and share important travel documents.
5. Simplify trip management through search, filtering, and pagination.
6. Keep users informed through email and in-app notifications.
7. Implement secure authentication and access control.

## 4. Target Users

TripSync is designed for:

- **Solo Travelers:** Users who want to organize their personal travel plans.
- **Friends and Groups:** People planning trips together.
- **Families:** Family members coordinating vacation schedules.
- **Communities and Organizations:** Groups arranging shared trips or activities.

## 5. Core Features and User Stories

### 5.1 Authentication and Account Management

**US-01 — User Registration and Login**

As a user, I want to register and log in securely so that I can access my personal trips.

Acceptance Criteria:
- Users can register using their name, email, and password.
- Email addresses must be valid and unique.
- Passwords are securely hashed.
- Users can log in and receive JWT access tokens.
- Protected endpoints require valid authentication.
- Refresh tokens and token expiration are implemented.

### 5.2 Trip Management

**US-02 — Create and Manage Trips**

As a user, I want to create and manage my trips so that I can organize my travel plans.

Acceptance Criteria:
- Users can create trips with a title, description, destination, start date, and end date.
- Users can view their trips and trip details.
- Trip owners can update and delete their trips.
- Users can search and filter trips by title, destination, and travel dates.

### 5.3 Trip Collaboration

**US-03 — Invite Members**

As a trip owner, I want to invite other users to my trip so that we can plan the journey together.

Acceptance Criteria:
- Trip owners can invite users through email.
- Invitations have pending, accepted, declined, and expired statuses.
- Invited users can accept or decline invitations.
- Accepted users become trip members.
- Only trip owners can manage trip invitations.

**US-04 — Manage Shared Itinerary**

As a trip member, I want to create, view, edit, and delete itinerary activities so that all members can collaboratively organize the trip.

Acceptance Criteria:
- Members can add itinerary activities.
- Activities include a title, description, location, date, start time, and end time.
- Members can edit and delete itinerary activities.
- The application records who created each activity.
- All members can access the latest saved itinerary.

### 5.4 Activity Proposal and Voting

**US-05 — Propose Travel Activities**

As a trip member, I want to propose activities so that I can suggest places or experiences to other members.

Acceptance Criteria:
- Members can create activity proposals.
- Proposals include a title, description, location, proposed schedule, and optional estimated cost.
- Members can view proposals belonging to their trips.
- Proposals have pending, accepted, rejected, and implemented statuses.

**US-06 — Vote on Proposals**

As a trip member, I want to vote on activity proposals so that the group can make travel decisions together.

Acceptance Criteria:
- Members can vote YES or NO on proposals.
- Each member can have only one active vote per proposal.
- Members can change or withdraw their votes.
- The application displays voting results.
- Only the trip owner can accept or reject a proposal.
- Accepted proposals can be added to the official itinerary.

### 5.5 File Management

**US-07 — Upload Shared Travel Documents**

As a trip member, I want to upload travel-related documents so that everyone in the trip can access important files.

Acceptance Criteria:
- Members can upload images and documents.
- Files are associated with their respective trips.
- The application validates file types and size limits.
- Members can view and download shared files.
- Members can delete their own uploads, while owners can delete any file in their trip.

### 5.6 Search and Notifications

**US-08 — Search and Filter Travel Plans**

As a user, I want to search and filter trips and activities so that I can easily find the information I need.

Acceptance Criteria:
- Users can search trips by title and destination.
- Users can filter trips by travel dates.
- Users can filter itinerary activities by date.
- Search results support pagination.

**US-09 — Receive Email Notifications**

As a user, I want to receive email notifications about important trip activities so that I stay informed about changes.

Acceptance Criteria:
- Users receive email invitations when invited to a trip.
- Trip owners receive notifications when invitations are accepted.
- Members receive notifications about new activity proposals.
- Members receive notifications when proposals are accepted or rejected.
- Relevant itinerary updates generate notifications.

### 5.7 Dashboard

**US-10 — View Trip Dashboard**

As a user, I want to view my upcoming and past trips so that I can monitor my travel plans.

Acceptance Criteria:
- The dashboard displays upcoming trips.
- The dashboard displays past trips.
- Users can view pending trip invitations.
- Users can access trip details directly from the dashboard.

## 6. Collaboration Model and Access Control

TripSync uses two user roles within each trip:

| Role | Permissions |
|---|---|
| Owner | Manage trip details, invite members, manage membership, edit itinerary, manage proposals, and make final proposal decisions. |
| Member | View trip details, edit shared itinerary activities, create proposals, vote on proposals, and manage permitted travel files. |

### Collaboration Workflows

**A. Direct Itinerary Editing**

1. A member opens a shared trip.
2. The member adds, edits, or deletes an itinerary activity.
3. The backend validates the member's access permissions.
4. Changes are saved to the database.
5. Other members can retrieve the updated itinerary.

**B. Proposal and Voting**

1. A member creates an activity proposal.
2. Other members review the proposal.
3. Members vote YES or NO.
4. The application displays the voting results.
5. The trip owner makes the final decision.
6. Accepted proposals can be added to the official itinerary.

TripSync uses standard REST API requests for collaboration in the initial version. Real-time synchronization and live chat are not included in the initial scope.

## 7. Business Rules

1. Users must authenticate before accessing protected features.
2. Only trip owners can update or delete the main trip information.
3. Only trip members can access private trip details, itineraries, and documents.
4. All trip members can manage shared itinerary activities.
5. Users cannot invite themselves to their own trips.
6. A user cannot join the same trip more than once.
7. Only trip members can create proposals and vote.
8. Each member can have only one active vote per proposal.
9. Only trip owners can make final proposal decisions.
10. Accepted proposals can be added to the official itinerary.
11. Activity end times must be later than start times.
12. Trip end dates cannot be earlier than start dates.

## 8. Database Design

TripSync uses a relational database with the following main entities:

| Entity | Description |
|---|---|
| User | Stores user account information. |
| Trip | Stores travel trip information and ownership. |
| TripMember | Connects users with trips and stores their roles. |
| TripInvitation | Stores invitations sent to potential trip members. |
| ItineraryActivity | Stores scheduled activities within a trip. |
| ActivityProposal | Stores activities proposed by trip members. |
| Vote | Stores member votes on activity proposals. |
| TravelFile | Stores metadata for uploaded travel documents. |
| Notification | Stores in-app notifications for users. |

### Entity Relationships

- One user can own multiple trips.
- A trip can have multiple members.
- A user can participate in multiple trips.
- A trip can have multiple invitations.
- A trip can contain multiple itinerary activities.
- A trip can contain multiple activity proposals.
- A proposal can receive votes from multiple members.
- A trip can contain multiple uploaded files.
- A user can receive multiple notifications.

### Important Constraints

- User email addresses must be unique.
- A user can only have one membership record per trip.
- A user can only have one vote per proposal.
- Invitation tokens must be unique.
- Foreign key relationships must maintain referential integrity.

## 9. Technology Stack

### Frontend
- Next.js
- TypeScript
- Tailwind CSS

### Backend
- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL

### Authentication and Security
- JWT authentication
- Refresh tokens
- bcrypt password hashing
- NestJS Guards and validation
- Input validation and sanitization

### Supporting Technologies
- Multer for file uploads
- Nodemailer for email notifications
- Jest and Supertest for backend testing

## 10. API Overview

The application exposes RESTful API endpoints.

| Module | Example Endpoints |
|---|---|
| Authentication | `/auth/register`, `/auth/login`, `/auth/refresh` |
| Trips | `/trips`, `/trips/:id` |
| Invitations | `/trips/:id/invitations`, `/invitations/:token/accept` |
| Itinerary | `/trips/:id/itinerary`, `/itinerary/:id` |
| Proposals | `/trips/:id/proposals`, `/proposals/:id/decision` |
| Voting | `/proposals/:id/vote` |
| Travel Files | `/trips/:id/files`, `/trips/:id/files/:fileId` |
| Notifications | `/notifications` |

All protected endpoints enforce authentication and appropriate access permissions.

## 11. Testing Strategy

Backend testing will use Jest, Supertest, and `@nestjs/testing`.

Testing will cover:

- Authentication and authorization.
- CRUD operations for main entities.
- Trip membership and invitation workflows.
- Shared itinerary management.
- Proposal and voting business logic.
- File upload validation.
- Search, filtering, and pagination.
- Invalid inputs and unauthorized access.
- Complete user workflows.

The project targets a minimum of 70% backend code coverage.

## 12. Project Scope and Limitations

### Included in the Initial Version
- Secure registration and login.
- Trip management.
- Trip invitations.
- Shared itinerary management.
- Activity proposals and voting.
- Travel document uploads.
- Search, filtering, and pagination.
- Email and in-app notifications.
- User dashboard.

### Potential Future Enhancements
- Real-time collaborative editing.
- Drag-and-drop itinerary scheduling.
- Automatic schedule conflict detection.
- Comments and discussions on proposals.
- Interactive maps and route planning.
- Travel budget management.
- AI-powered travel recommendations.

The initial version focuses on travel planning and collaboration. Booking flights, hotels, payment processing, and real-time messaging are outside the initial project scope.

## 13. Expected Outcome

TripSync is expected to provide a functional collaborative travel planning platform where users can organize trips, invite companions, manage shared itineraries, and make group travel decisions through a proposal and voting system.

The project demonstrates the implementation of a modern web application using RESTful APIs, authentication, authorization, relational database design, file handling, email integration, and backend automated testing.
