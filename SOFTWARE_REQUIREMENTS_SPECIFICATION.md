# Software Requirements Specification (SRS)

## Smart Campus Management and Academic Portal

| Document Item | Details |
|---|---|
| Project Name | Smart Campus |
| Document Version | 1.0 |
| Status | Initial SRS |
| Prepared Date | December 1, 2026 |
| Intended Audience | Project owner, developers, testers, administrators, faculty, and students |
| Primary Technology | Next.js, React, TypeScript, Auth.js, Prisma, and PostgreSQL |

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification defines the functional and non-functional requirements for **Smart Campus**, a role-based web application for academic campus operations. It describes the system as implemented in the repository and provides a baseline for development, testing, maintenance, and future enhancement.

### 1.2 Scope

Smart Campus provides the following capabilities:

- Registration and login for Students, Teachers, and Administrators
- Identity and official-document verification
- Administrator approval or rejection of pending accounts
- Role-based dashboards
- User profile management
- Timetable creation, editing, deletion, viewing, filtering, and clash detection
- Teacher availability management
- Student-to-teacher appointment booking and appointment lifecycle management
- Teacher attendance recording
- Student attendance tracking and reporting
- Announcements and notifications
- Password reset through email
- Live campus room and faculty status information
- Official 2026 timetable synchronization

The system is designed for web browsers on desktop and mobile devices.

### 1.3 Definitions and Acronyms

| Term | Definition |
|---|---|
| Admin | An approved user who manages campus verification and academic scheduling |
| Teacher | An approved faculty user who manages availability, appointments, timetables, and attendance |
| Student | An approved enrolled user who views schedules and attendance and requests appointments |
| SRS | Software Requirements Specification |
| Timetable Slot | A scheduled class associated with a course, section, room, teacher, day, and time |
| Clash | An overlapping allocation of the same room, teacher, or section |
| Co-teacher | A second teacher associated with a timetable slot |
| Appointment | A scheduled meeting request between a student and a teacher |
| P-I to P-IV | Academic batch parts Part-I through Part-IV |

### 1.4 References

- Repository README
- Prisma database schema
- Next.js application routes and server actions
- Project unit and integration tests

### 1.5 Assumptions and Constraints

- PostgreSQL is the primary database.
- The system uses environment variables for database credentials, authentication secrets, and SMTP configuration.
- Email delivery depends on a correctly configured SMTP service.
- PostgreSQL may store timetable and availability times as timezone-independent time values.
- An account must be approved before full role-based dashboard access is granted.
- Demo seed data is for demonstration and deployment setup.
- Some dashboard statistics and recent activity shown in the current interface are presentation data and should not be interpreted as live database reports until replaced by dynamic queries.

## 2. Overall Description

### 2.1 Product Perspective

Smart Campus is a central web-based academic portal. It connects authentication, user verification, academic timetables, attendance, appointments, campus communications, and profile information in one system.

The primary external interfaces are the user's web browser, PostgreSQL through Prisma, Auth.js authentication, and an SMTP email provider.

### 2.2 User Classes

#### 2.2.1 Student

A student can register, verify an email address, upload official documents, manage a profile, view timetables, review attendance, view announcements and notifications, select a teacher, request appointments, and cancel pending appointment requests.

#### 2.2.2 Teacher

A teacher can manage a profile, view academic timetables and assigned classes, maintain weekly availability, manage appointment requests, mark attendance for assigned sections, and publish or delete announcements.

#### 2.2.3 Administrator

An administrator can review registration documents, approve or reject accounts, manage courses, sections, rooms, and timetable slots, publish announcements, and access administrative campus information.

### 2.3 Operating Environment

- Modern desktop and mobile web browsers
- Next.js application server
- PostgreSQL database
- SMTP email service
- HTTP/HTTPS network connection

### 2.4 System Context

```text
Users <-> Web Browser <-> Next.js Application <-> Prisma ORM <-> PostgreSQL
                                      |
                                      + <-> SMTP Email Provider
                                      |
                                      + <-> Auth.js Sessions
```

### 2.5 Design and Implementation Constraints

- Server actions must verify the signed-in role before permitting mutations.
- Record ownership must be enforced for student, teacher, and profile operations.
- Passwords must be stored as bcrypt hashes.
- Verification documents must be stored and accessed securely.
- Database credentials and email credentials must not be stored in source control.
- Timetable changes must prevent room, teacher, and section conflicts.

## 3. System Features

### FR-1 Authentication and Account Login

**Priority:** High

The system shall:

1. Allow approved users to log in using email and password.
2. Normalize email addresses before lookup.
3. Reject incorrect credentials.
4. Store passwords as bcrypt hashes.
5. Use JWT-based authenticated sessions.
6. Prevent pending, rejected, or unapproved accounts from obtaining full dashboard access.
7. Redirect a signed-out user attempting to access protected routes to `/login`.
8. Redirect an authenticated user attempting to access another role's area to the user's own dashboard.

### FR-2 Account Registration

**Priority:** High

The system shall:

1. Permit registration as Student, Teacher, or Administrator.
2. Collect name, email, password, role, department, and role-specific verification documents.
3. Reject duplicate email addresses.
4. Validate email format and password length.
5. Require a valid department.
6. Upload all required role-specific documents in the initial registration transaction.
7. Set new accounts to pending verification.
8. Mark an admin registration as pending for admin approval.

#### Role-Specific Student Documents

- Student ID Card
- College Admission Letter
- Intermediate Marks Sheet

#### Role-Specific Teacher Documents

- Appointment Order
- Faculty Joining Letter

#### Role-Specific Administrator Documents

- HEC-Verified Degree
- Government Gazetted Notification
- Registrar / Vice-Chancellor Authorization Letter

### FR-3 Email Verification

**Priority:** High

The system shall:

1. Generate a six-digit verification code.
2. Hash and store the verification code.
3. Set a ten-minute code expiration period.
4. Limit failed verification attempts.
5. Apply a resend cooldown.
6. Allow an authenticated user to upload missing verification documents.
7. Prevent dashboard access while verification is pending.

### FR-4 Account Review

**Priority:** High

An approved administrator shall be able to:

1. View all pending student, teacher, and administrator registrations.
2. View applicant names, roles, departments, submission dates, and uploaded documents.
3. Approve or reject a pending account.
4. Verify that required documents have been submitted before approval.
5. Update the applicant status and, for administrators, the administrative approval status.
6. Prevent a request that was already reviewed from being reviewed twice.

### FR-5 Password Reset

**Priority:** High

The system shall:

1. Accept a password-reset request using email.
2. Generate a one-time reset link.
3. Send the reset link through SMTP.
4. Expire reset links after thirty minutes.
5. Reject already-used reset links.
6. Enforce the configured password requirements.

### FR-6 Profile Management

**Priority:** Medium

The system shall allow a Student or Teacher to update:

- Name
- Department
- Semester, for students
- Roll number
- CNIC
- Father name
- Surname
- Category
- Academic year
- Validity date
- Phone number
- Blood group
- Emergency contact
- LinkedIn URL
- GitHub URL
- Password
- PNG, JPEG, or WebP profile image

The system shall:

1. Restrict profile changes to the signed-in student or teacher.
2. Limit uploaded profile images to 2 MB.
3. Validate CNIC, phone, social URLs, blood group, and password values.
4. Reject duplicate roll numbers belonging to another user.
5. Allow removal of an existing profile image.

### FR-7 Timetable Management

**Priority:** High

An administrator or permitted timetable editor shall be able to create, edit, and delete:

1. Courses
2. Sections
3. Rooms
4. Weekly timetable slots

The system shall:

1. Require a unique course code.
2. Require a course's assigned teacher to match the course teacher.
3. Require sections to include a department, program, batch part, and semester.
4. Restrict programs to BSIT, BSSW, and BSDS.
5. Restrict batch parts to Part-I through Part-IV.
6. Restrict period numbers to 1 through 7.
7. Require positive room capacity.
8. Prevent room clashes.
9. Prevent primary or co-teacher clashes.
10. Prevent section clashes.
11. Reject a timetable slot whose start time is not earlier than its end time.
12. Allow adjacent time ranges, for example, a class ending at 10:00 and another starting at 10:00.
13. Support primary and co-teacher assignments.
14. Revalidate related timetable pages after updates.

### FR-8 Timetable Viewing

**Priority:** High

The system shall:

1. Provide an administrative timetable management view.
2. Allow students to view schedules by program and batch part.
3. Automatically select a student's first available enrolled program and part.
4. Allow a student to browse other available schedules.
5. Allow teachers to view all departments and sections.
6. Identify classes assigned to the currently signed-in teacher.
7. Display course code, course name, room, section, teacher, day, and time.
8. Support timetable export functionality where provided by the UI.

### FR-9 Teacher Availability

**Priority:** High

A teacher shall be able to:

1. Add a weekly free-time slot.
2. Delete a free-time slot owned by that teacher.
3. Select a valid weekday and time range.
4. Prevent overlapping availability slots on the same day.
5. Prevent start times that are later than or equal to end times.

### FR-10 Student Appointment Booking

**Priority:** High

A student shall be able to:

1. View approved teachers.
2. Select a teacher.
3. Select an appointment date and time.
4. Add an optional note of no more than 1,000 characters.
5. Submit a pending appointment request.
6. View requests and their statuses.
7. Cancel a pending request.

The system shall reject a request when:

1. The date is in the past.
2. The time falls outside the teacher's availability.
3. The requested range overlaps another active appointment for the teacher.
4. The same student already has another overlapping active appointment.
5. The range has invalid start or end times.

Back-to-back appointments shall be permitted.

A conflict with a teaching timetable shall be shown as a warning and shall not block the booking.

### FR-11 Teacher Appointment Management

**Priority:** High

A teacher shall be able to:

1. View appointment requests assigned to that teacher.
2. Approve a pending request.
3. Reject a pending request.
4. Reschedule an active or pending appointment.
5. Validate rescheduled times against availability and conflicts.
6. Receive notifications for student activity.

The system shall notify the student after approval, rejection, cancellation, or rescheduling.

### FR-12 Attendance Recording

**Priority:** High

A teacher shall be able to:

1. Select an assigned timetable slot.
2. Select an attendance date.
3. Load the enrolled student roster.
4. Mark each student as Present, Late, or Absent.
5. Save or update attendance records.
6. Record which teacher marked or updated the attendance.

The system shall:

1. Verify that the timetable slot belongs to the signed-in primary or co-teacher.
2. Verify that submitted students are members of the slot's section.
3. Reject malformed or incomplete submissions.
4. Prevent duplicate attendance records for the same student, timetable slot, and date.
5. Allow existing records to be updated.

### FR-13 Student Attendance Viewing

**Priority:** High

The system shall allow a student to:

1. View overall attendance percentage.
2. View Present, Late, and Absent totals.
3. View attendance by course and semester.
4. View class-by-class attendance history.
5. Display a warning when overall attendance is below 75%.
6. Count both Present and Late records as attended for subject and overall attendance calculations.

### FR-14 Announcement Management

**Priority:** Medium

An administrator or teacher shall be able to:

1. Publish an announcement.
2. Target all users or a department.
3. Optionally target a department and semester.
4. Delete an announcement they created.
5. Allow an administrator to delete any announcement.

The system shall:

1. Limit titles to 160 characters.
2. Limit messages to 5,000 characters.
3. Validate target department and semester combinations.
4. Create in-app notifications for eligible recipients.
5. Attempt email notification delivery to eligible recipients.
6. Keep the published announcement even if email delivery fails.

### FR-15 Notifications

**Priority:** Medium

The system shall:

1. Store notifications per user.
2. Return unread notifications with a current unread count.
3. Support read and unread states.
4. Mark one notification as read.
5. Mark all notifications as read.
6. Provide an optional navigation link for a notification.
7. Notify approved administrators when an account is submitted or its verification documents are updated.
8. Notify account holders when their verification is approved or rejected; rejected applicants shall also receive an email because they cannot access the dashboard.
9. Notify affected users when announcements are published, appointments change, attendance is marked or updated, and timetable classes are added, changed, or removed.
10. Refresh the unread count automatically while a dashboard is open.

### FR-16 Campus Status

**Priority:** Medium

The system shall provide a campus status view to authorized administrators and students showing:

1. Registered rooms
2. Registered teachers
3. Weekly timetable slots
4. Room, course, section, department, and assigned teacher information
5. Start and end times

### FR-17 Official Timetable Synchronization

**Priority:** High

The system shall support synchronization of official timetables for:

- BSIT
- BSSW
- BSDS
- Part-I through Part-IV

The synchronization process shall:

1. Store each occupied 45-minute period as an individual timetable slot.
2. Preserve room and instructor assignments listed in the source.
3. Use clearly named Unassigned records when an instructor or room is not listed.
4. Not fabricate missing instructor or room assignments.
5. Add accounts for listed instructors as needed.
6. Replace the timetable slots for official sections during synchronization.
7. Delete attendance records linked to replaced timetable slots.

### FR-18 Role-Based Dashboards

**Priority:** Medium

The system shall provide:

1. A Student Dashboard
2. A Teacher / Faculty Dashboard
3. A Campus Management Center for administrators

Dashboards shall provide navigation to timetables, appointments, attendance, announcements, profiles, and available role-specific operations.

## 4. External Interface Requirements

### 4.1 User Interface

- The application shall use a responsive, browser-based interface.
- Pages shall include clear titles and role-specific navigation.
- Forms shall report validation and database errors in readable text.
- Protected pages shall not expose role-inaccessible content.
- Actions shall show success or failure feedback.
- The interface shall remain usable on mobile and desktop screen sizes.

### 4.2 Software Interfaces

| Interface | Purpose |
|---|---|
| PostgreSQL | Persistent storage for users, schedules, appointments, attendance, announcements, and notifications |
| Prisma ORM | Database schema mapping, queries, migrations, and transactions |
| Auth.js | Credential authentication and JWT sessions |
| SMTP | Verification, password reset, and announcement email delivery |
| Next.js Server Actions | Secure application mutations |
| Next.js Routes | Browser and API endpoints |

### 4.3 API and Route Requirements

The system shall provide server actions and routes for authentication, password reset, timetable retrieval, verification-document download, registration, profile updates, appointment management, announcements, availability, and attendance.

Verification document routes shall prevent users from accessing documents they are not authorized to view.

## 5. Data Requirements

### 5.1 Core Data Entities

| Entity | Main Data |
|---|---|
| User | Name, email, password hash, role, status, department, semester, profile details |
| Verification Document | User, document type, filename, MIME type, binary content |
| Email Verification Code | User, code hash, expiration, attempts |
| Password Reset Token | User, token hash, expiration |
| Course | Code, name, assigned teacher |
| Section | Name, department, program, batch part, semester |
| Enrollment | Student and section relationship |
| Room | Name and capacity |
| Timetable Slot | Course, section, room, primary teacher, co-teachers, day, period, and times |
| Availability Slot | Teacher, weekday, and time range |
| Appointment | Student, teacher, date, time, status, and note |
| Attendance | Student, section, timetable slot, course code, date, status, marker |
| Announcement | Title, message, target department, target semester, creator |
| Notification | User, title, message, type, read state, link |

### 5.2 Data Integrity Requirements

- Email addresses shall be unique.
- Roll numbers shall be unique when populated.
- Course codes shall be unique.
- Room names shall be unique.
- Enrollment pairs shall be unique.
- Verification document types shall be unique per user and document type.
- Attendance shall be unique per student, timetable slot, and date.
- Cascading deletion shall be implemented only where explicitly appropriate.
- Foreign-key relationships shall prevent orphaned core records.

### 5.3 Data Retention

- Expired email verification codes should be deleted.
- Used or expired password reset tokens should be deleted or rejected.
- Replaced official timetable synchronization should delete attendance linked to removed slots.
- Audit information such as attendance marker and announcement creator should be preserved.

## 6. Security Requirements

### SR-1 Authentication

- The system shall reject invalid credentials.
- The system shall use bcrypt with an appropriate work factor.
- The system shall use Auth.js JWT sessions.
- The system shall revalidate the current database status during session use.

### SR-2 Authorization

- Every role-restricted server action shall verify the signed-in role.
- Students shall not change another student's attendance or appointments.
- Teachers shall not edit timetable or attendance records for classes not assigned to them.
- Administrators shall not allow pending or rejected administrators to perform approved-admin actions.
- Record ownership checks shall be performed on the server.

### SR-3 Data Protection

- Credentials shall be excluded from source control.
- Verification document data shall not be exposed through unprotected routes.
- SMTP credentials and database credentials shall remain in environment configuration.
- Password reset and verification codes shall be stored as hashes.
- Uploaded profile and verification files shall be validated.

### SR-4 Input Validation

The system shall validate:

- Email format
- Password length
- Required text fields
- Numeric ranges
- Time ranges
- Dates
- CNIC format
- Phone format
- HTTP/HTTPS profile URLs
- Uploaded image MIME types
- Uploaded document types and sizes

## 7. Non-Functional Requirements

### NFR-1 Availability

The system should remain accessible while the application server and database are operational. External SMTP failures should not corrupt or remove successfully created database records.

### NFR-2 Performance

- Standard interactive pages should return within 3 seconds under normal network and database conditions.
- Timetable clash checks should complete before a slot is saved.
- Notification lists should be limited to a practical recent-data set.
- Database indexes should support role, timetable, attendance, notification, appointment, and verification queries.

### NFR-3 Scalability

The database and application should support growth in users, sections, timetable entries, appointments, attendance records, announcements, and notifications.

### NFR-4 Reliability

- Database mutations requiring multiple records should use transactions.
- Concurrent updates should be detected where practical.
- Attendance, registration, and timetable synchronization should avoid partial invalid states.

### NFR-5 Usability

- Role-specific workflows should be reachable from the appropriate dashboard.
- Validation errors should explain the required correction.
- Long pages should be arranged into clear sections and tables.
- Success feedback shall not hide a failure to send email.

### NFR-6 Maintainability

- Role-specific server logic should remain separate from reusable UI components.
- Appointment, clash, attendance, verification, and timetable rules should be implemented in reusable helper modules.
- Database changes should be represented through Prisma migrations.
- Automated tests should cover conflict detection and state-validation behavior.

### NFR-7 Compatibility

The interface should support current major desktop and mobile browsers. Database times should be handled consistently as timezone-independent clock values.

### NFR-8 Traceability

Each functional requirement should be testable through a route, server action, or reusable domain rule.

## 8. Validation and Acceptance Criteria

### 8.1 Authentication

- A valid approved account can sign in.
- An invalid password cannot authenticate.
- A pending account cannot open its dashboard.
- A signed-out user is redirected to login.
- A student cannot open teacher or admin pages directly.

### 8.2 Registration and Verification

- All role-specific required documents are enforced.
- Duplicate email addresses are rejected.
- Missing documents can be identified and uploaded.
- Approval enables dashboard access.
- Rejection prevents dashboard access.

### 8.3 Timetable

- The system prevents overlapping room, teacher, and section allocations.
- Adjacent periods without overlap are accepted.
- Invalid time ranges are rejected.
- Period values outside 1 to 7 are rejected.
- Editing or deleting a slot updates timetable views.
- Affected teachers and enrolled students receive notifications when a class is added, changed, or removed.

### 8.4 Appointments

- A booking outside availability is rejected.
- Past dates are rejected.
- Teacher and student double-bookings are rejected.
- Back-to-back ranges are accepted.
- Timetable overlap produces a warning only.
- Approval, rejection, cancellation, and rescheduling produce notifications.

### 8.5 Attendance

- Only assigned primary or co-teachers can load and save a class roster.
- Submitted records must match enrolled students.
- Present, Late, and Absent values are accepted.
- A student is notified when attendance is first marked or its status changes.
- Attendance below 75% produces a student warning.

### 8.6 Announcements and Notifications

- Authorized roles can publish announcements.
- Targeting validates department and semester.
- Only permitted users can delete records.
- Notifications support read-state updates.

### 8.7 Password Reset

- A reset link expires after thirty minutes.
- A reset link cannot be reused.
- Password rules are enforced.

## 9. Testing Strategy

The project should maintain automated tests for:

- Timetable clash detection
- Appointment availability and overlap validation
- Attendance percentage calculation
- Password reset helpers
- Email verification
- Verification document validation
- Calendar export
- Timetable synchronization and official 2026 schedules
- Campus status calculations

Tests should cover both valid and invalid boundaries, including back-to-back ranges, past dates, duplicate records, invalid times, missing documents, and unauthorized actions.

## 10. Deployment Requirements

The deployment environment shall define:

- `DATABASE_URL`
- `DIRECT_URL`
- `AUTH_SECRET`
- `APP_URL`
- SMTP host, port, username, password, and sender address
- Seed passwords for demo accounts

Before deployment:

1. Generate the Prisma client.
2. Apply committed migrations.
3. Configure seed data if required.
4. Run the test suite.
5. Build the Next.js application.
6. Configure external SMTP access.
7. Verify protected-route behavior.

## 11. Future Enhancements

The following features are recommendations and are not requirements of the current implementation:

- Dynamic replacement of static dashboard metrics
- Calendar and timetable mobile notifications
- Two-factor authentication
- Push notifications
- File encryption at rest
- Detailed audit logs
- Reporting exports for departments and semesters
- REST or GraphQL API documentation
- Online class and video-meeting integration
- Real-time campus room occupancy
- Student fee and result modules
- Role-based content moderation

## 12. Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Project Sponsor |  |  |  |
| Project Manager |  |  |  |
| Lead Developer |  |  |  |
| Quality Assurance Lead |  |  |  |
