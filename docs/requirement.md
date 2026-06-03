# Task Manager & Workforce Platform

## Sprint-Based Project & Task Management with Integrated Ticketing and HR Module

**Version:** 1.4
**Date:** 01 June 2026
**Status:** Draft – For Review

---

# Table of Contents

* Introduction

  * Purpose
  * Scope
  * Intended Audience
  * Definitions
* Product Overview
* User Roles
* Functional Requirements

  * User & Role Management
  * Project Management
  * Sprint Management
  * Task Management
  * Ticketing System
  * HR & Staff Management
  * Notifications & Reporting
  * Communication & Chat
  * Analytics & Insights
  * Project Workflow & Approvals
* Role Permission Matrix
* Non-Functional Requirements
* Data Model
* Assumptions & Constraints
* Future Scope

---

# Introduction

## Purpose

The Task Manager & Workforce Platform is a web-based solution designed for IT service organizations to manage:

* Project delivery
* Sprint planning
* Task execution
* Ticket management
* Employee attendance
* HR documentation

The platform combines project management and workforce management into a unified system.

---

## Scope

The system covers three major domains:

### 1. Delivery Management

* Projects
* Sprints
* Tasks
* Agile/Scrum workflow

### 2. Ticketing System

* Internal tickets
* Client tickets
* Issue tracking
* Support requests

### 3. Workforce / HR Management

* Attendance tracking
* Leave management
* Offer letters
* Salary slips
* Employee records

### Out of Scope

* Payroll calculations
* Tax filing
* Accounting
* Invoicing
* Recruitment management
* Applicant tracking

---

## Intended Audience

* Project Sponsors
* Product Owners
* Development Teams
* QA Teams
* HR Teams
* Vendors
* Stakeholders

---

## Definitions

| Term    | Meaning                             |
| ------- | ----------------------------------- |
| Sprint  | Fixed delivery period (1-4 weeks)   |
| Backlog | Tasks not assigned to a sprint      |
| Ticket  | Request, issue, or support item     |
| SLA     | Service Level Agreement             |
| Role    | Permission group                    |
| SRS     | Software Requirements Specification |

---

# Product Overview

The platform is a role-based multi-user web application.

Features include:

* Secure login
* Project dashboards
* Sprint boards
* Task tracking
* Ticketing
* Attendance management
* HR document generation
* Analytics dashboards
* Chat system

Responsive design must support:

* Desktop
* Tablet
* Mobile browsers

---

# User Roles

## Admin

Responsibilities:

* Manage users
* Manage projects
* Configure system
* Access HR module
* Raise tickets
* Approve workflows

---

## Team Lead

Responsibilities:

* Manage projects
* Manage sprints
* Assign tasks
* Monitor progress
* Resolve tickets

---

## Team Member

Responsibilities:

* Execute assigned tasks
* Update task status
* Log work
* Mark attendance
* Raise tickets

---

## Client

Responsibilities:

* View project progress
* Raise tickets
* Track tickets
* Request projects

Restrictions:

* Cannot access internal data
* Cannot access HR information

---

## HR

Responsibilities:

* Attendance management
* Leave management
* Offer letter generation
* Salary slip generation
* Employee records

---

## UI/UX Designer

Responsibilities:

* Own Design stage
* Submit design for approval

---

## Developer

Responsibilities:

* Build application features
* Complete development stage

---

## Tester / QA

Responsibilities:

* Verify deliverables
* Approve testing stage

---

# Functional Requirements

---

# User & Role Management

## Features

### User Management

* Create users
* Edit users
* Deactivate users
* Delete users

### Authentication

* Email/password login
* Password reset
* Optional 2FA

### Authorization

Role-Based Access Control (RBAC)

### Audit Logs

Track:

* Logins
* Updates
* Document generation
* Critical actions

---

# Project Management

## Features

### Project Creation

Project includes:

* Name
* Description
* Client
* Team Lead
* Team Members
* Start Date
* End Date

### Project Status

* Planned
* Active
* On Hold
* Completed

### Project Dashboard

Display:

* Active sprints
* Open tasks
* Tickets
* Progress

### Backlog

Store tasks not assigned to a sprint.

---

# Sprint Management

## Sprint Fields

* Name
* Goal
* Start Date
* End Date

## Sprint Status

* Planned
* Active
* Completed

## Sprint Board

Columns:

* To Do
* In Progress
* Review
* Done

## Sprint Closure

Incomplete tasks can be moved to:

* Backlog
* Next sprint

## Metrics

* Committed tasks
* Completed tasks
* Burndown chart

---

# Task Management

## Task Definition

Every task must contain:

| Field               | Required |
| ------------------- | -------- |
| Task ID             | Auto     |
| Title               | Yes      |
| Description         | Yes      |
| Acceptance Criteria | Yes      |
| Project             | Yes      |
| Sprint              | Yes      |
| Assignee            | Yes      |
| Priority            | Yes      |
| Start Date          | Yes      |
| Due Date            | Yes      |
| Estimate            | Optional |
| Tags                | Optional |
| Attachments         | Optional |

---

## Task Assignment

### Team Lead

Can:

* Assign tasks
* Reassign tasks

### Team Member

Can:

* Create tasks
* Self-assign
* Assign within project

### Rules

* One accountable assignee
* Assignment history maintained
* Notifications sent

---

## Time Constraints

### Requirements

Each task must have:

* Start Date
* Due Date

### Validation

* Due Date ≥ Start Date
* Sprint boundary validation

### Alerts

* Due soon
* Overdue

### Time Tracking

Support:

* Estimated hours
* Actual hours

---

## Task Workflow

### Statuses

```text
To Do
   ↓
In Progress
   ↓
In Review
   ↓
Done

Blocked
Reopened
```

### Supported States

| Status      | Description         |
| ----------- | ------------------- |
| To Do       | Not started         |
| In Progress | Active work         |
| Blocked     | Waiting             |
| In Review   | Pending review      |
| Done        | Accepted            |
| Reopened    | Returned for rework |

### Tracking

Store:

* Status history
* User
* Timestamp

---

## Collaboration

Features:

* Comments
* Attachments
* Audit history
* My Tasks dashboard

---

# Ticketing System

## Ticket Creation

Allowed Users:

* Admin
* Team Lead
* Team Member
* Client

---

## Ticket Fields

* Ticket ID
* Title
* Description
* Category
* Priority
* Project
* Attachments
* Raiser

---

## Ticket Status

```text
New
 ↓
Open
 ↓
In Progress
 ↓
Resolved
 ↓
Closed

On Hold
Reopened
```

---

## Ticket Features

* Assignment
* Replies
* Attachments
* SLA tracking
* Satisfaction rating

---

## Ticket Categories

Examples:

* Bug
* Change Request
* Support
* Access Request
* HR Request

---

# HR & Staff Management

---

## Attendance Management

### Attendance Types

* Present
* Absent
* Half-Day
* Work From Home
* Holiday

### Features

* Check-in
* Check-out
* Leave requests
* Approval workflow
* Monthly reports

---

## Offer Letters

### Features

Generate from templates using:

* Name
* Designation
* Salary
* Joining Date

### Outputs

* PDF
* Email delivery

---

## Salary Slips

### Features

Generate from:

* Basic Salary
* Allowances
* Deductions
* Net Pay

### Security

Only visible to:

* Employee
* HR
* Admin

---

## Employee Records

Store:

* Personal Details
* Department
* Designation
* Joining Date
* Documents

---

# Notifications & Alerts

## Notification Channels

### Toast Notifications

Real-time popup alerts.

### Notification Center

* Read
* Unread
* Timestamp

### Email Notifications

Offline alerts.

### Badge Counters

Unread counts on:

* Tasks
* Tickets
* Chat

---

## Notification Events

### Tasks

* Assigned
* Reassigned
* Due Soon
* Overdue
* Status Changed

### Tickets

* Created
* Assigned
* Updated
* Resolved
* Closed

### HR

* Leave Approval
* Offer Letter Issued
* Salary Slip Issued

### Chat

* New Message

---

# Communication & Chat

---

## Ticket Linked Chat

Participants:

* Client
* Team Lead
* Assigned Member

Features:

* Real-time messaging
* Attachments
* Read status

---

## Internal Notes

Hidden from clients.

---

## Team Chat

Features:

* Project chat rooms
* Group chat
* Direct messages
* Task references
* Ticket references

---

## General Chat Features

* Search history
* Role permissions
* Presence indicators
* Message audit trail

---

# Analytics & Project Insights

---

## Project Analytics

Metrics:

* Total Tasks
* Completed
* Pending
* Overdue
* Completion %

### Sprint Analytics

* Planned vs Completed
* Burndown
* Burnup

### Ticket Analytics

* Open Tickets
* Closed Tickets
* SLA Breaches

---

## Team Analytics

Metrics:

* Assigned Tasks
* Completed Tasks
* Pending Tasks
* Overdue Tasks
* Completion Rate
* Workload Distribution

---

## Dashboards

### Admin

All data.

### Team Lead

Own projects.

### Team Member

Own tasks.

### Client

Own projects only.

---

# Project Workflow & Approvals

## Workflow Diagram

```text
Project Request
      │
      ▼
1. Intake / Approval
      │
      ▼
2. UI/UX Design
      │
      ▼
3. Design Approval
      │
      ▼
4. Development
      │
      ▼
5. Testing / QA
      │
      ▼
6. Final Approval / Release
      │
      ▼
   Completed
```

### Rework Path

```text
Design Rejected
      │
      ▼
UI/UX Design

Testing Failed
      │
      ▼
Development
```

---

## Workflow Stages

| Stage             | Owner      |
| ----------------- | ---------- |
| Intake & Approval | Admin      |
| UI/UX Design      | Designer   |
| Design Approval   | Lead/Admin |
| Development       | Developer  |
| Testing           | QA         |
| Release           | Lead/Admin |

---

## Stage Status

* Not Started
* In Progress
* Submitted
* Approved
* Rejected

---

## Workflow Rules

* Previous stage must be approved
* Cannot skip stages
* Rejection requires comments
* Audit history mandatory

---

# Role Permission Matrix

| Function        | Admin | Lead | Member | Client | HR |
| --------------- | ----- | ---- | ------ | ------ | -- |
| Manage Users    | ✓     | -    | -      | -      | -  |
| Manage Projects | ✓     | ✓    | -      | -      | -  |
| View Progress   | ✓     | ✓    | △      | △      | -  |
| Manage Sprints  | ✓     | ✓    | △      | -      | -  |
| Work On Tasks   | ✓     | ✓    | ✓      | -      | -  |
| Raise Tickets   | ✓     | ✓    | ✓      | ✓      | △  |
| Resolve Tickets | ✓     | ✓    | △      | -      | -  |
| Attendance      | ✓     | ✓    | ✓      | -      | ✓  |
| Offer Letters   | ✓     | -    | -      | -      | ✓  |
| Salary Slips    | ✓     | -    | -      | -      | ✓  |
| Ticket Chat     | ✓     | ✓    | ✓      | △      | -  |
| Team Chat       | ✓     | ✓    | ✓      | -      | △  |
| Analytics       | ✓     | △    | △      | △      | -  |

---

# Non-Functional Requirements

## Usability

* Responsive UI
* Mobile friendly
* User-friendly navigation

## Performance

* Page load under 3 seconds
* Support expected concurrent users

## Security

* Password hashing
* HTTPS
* Role-based access

## Reliability

* High availability
* Automated backups

## Scalability

* Support increasing users
* Support increasing projects

## Auditability

* Track sensitive actions

## Compatibility

* Chrome
* Firefox
* Safari
* Edge

---

# Data Model

## User

```text
id
name
email
role
status
department
```

## Project

```text
id
name
client
lead
members
status
dates
```

## Sprint

```text
id
project
name
goal
startDate
endDate
status
```

## Task

```text
id
project
sprint
title
assignee
status
priority
estimate
dueDate
```

## Ticket

```text
id
referenceNumber
raiser
project
category
priority
status
assignee
sla
```

## Attendance

```text
id
employee
date
status
checkIn
checkOut
```

## Leave

```text
id
employee
type
dates
status
approver
```

## Document

```text
id
employee
type
period
file
issuedDate
```

## Salary Component

```text
employee
basic
allowances
deductions
netPay
effectivePeriod
```

---

# Assumptions

* Company branding pending
* Sprint length pending confirmation
* Leave policy pending confirmation
* SLA targets pending confirmation
* HR role may be separate or merged with Admin

---

# Constraints

* Salary data must remain confidential
* HR data must remain confidential
* Clients cannot access other clients' projects
* Clients cannot access internal records

---

# Future Scope

## Payroll

* Automated payroll processing
* Tax calculations
* Statutory compliance

## Recruitment

* Applicant Tracking System
* Candidate management
* Onboarding workflow

## Advanced Workforce Features

* Biometric attendance
* GPS attendance
* Mobile applications
* Advanced time tracking

## Finance

* Invoicing
* Accounting integrations
* Client billing

---

# Review Items

Before finalization, confirm:

1. Company name and branding
2. Sprint duration
3. Leave policy
4. SLA targets
5. HR role structure
6. Approval requirements
7. Client approval stages

Once approved, this document will serve as the baseline for system design, architecture, development, testing, and deployment.
