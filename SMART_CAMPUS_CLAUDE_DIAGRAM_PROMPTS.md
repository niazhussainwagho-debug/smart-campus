# Claude Prompts for Smart Campus Diagrams

Use the prompt blocks below in Claude one at a time. Paste only one prompt for each diagram. Ask Claude to provide the final result as a downloadable PNG or SVG image without textual instructions, Mermaid code, source code, or explanations.

## Prompt 1: Use Case Diagram

```text
Create a professional use case diagram for the “Smart Campus Management and Academic Portal.”

CRITICAL OUTPUT REQUIREMENT:
- Give me the diagram ONLY in image format.
- Create and provide one clean PNG image and, if possible, an SVG image.
- Do not give any textual explanation, Mermaid code, PlantUML code, XML, code block, or notes.
- The final image must look as if it was designed manually in draw.io / diagrams.net.
- Do not show a chatbot-style response or any surrounding interface.

PROJECT CONTEXT:
This is a role-based academic portal built with Next.js, React, TypeScript, Auth.js, Prisma, and PostgreSQL. The main actors are:
- Student
- Teacher
- Administrator

DIAGRAM REQUIREMENTS:
1. Draw three stick actors on the left side: Student, Teacher, and Administrator.
2. Place a large labeled system boundary on the canvas:
   “Smart Campus Management and Academic Portal.”
3. Inside the system boundary, include these use cases:
   - Register and Verify Account
   - Login
   - Reset Password
   - Manage Profile
   - View Timetable
   - View Attendance
   - Request Appointment
   - Cancel Pending Appointment
   - Set Availability
   - Review and Respond to Appointments
   - Record Attendance
   - Manage Courses
   - Manage Sections
   - Manage Rooms
   - Manage Timetable Slots
   - Review and Approve Accounts
   - Publish Announcement
   - View Notifications
   - View Campus Status
4. Show Student relationships:
   - Register and Verify Account
   - Login
   - Manage Profile
   - View Timetable
   - View Attendance
   - Request/Cancel Appointment
   - View Announcements
   - View Notifications
   - View Campus Status
5. Show Teacher relationships:
   - Login
   - Manage Profile
   - View Timetable
   - Set Availability
   - Review and Respond to Appointments
   - Record Attendance
   - Publish Announcement
   - View Notifications
6. Show Administrator relationships:
   - Login
   - Review and Approve Accounts
   - Manage Courses
   - Manage Sections
   - Manage Rooms
   - Manage Timetable Slots
   - Publish Announcement
   - View Campus Status
   - View Notifications
7. Use dashed arrows for “includes” relationships where relevant, for example:
   - Login includes Authenticate User
   - Request Appointment includes Validate Availability and Prevent Double Booking
   - Manage Timetable Slot includes Detect Room/Teacher/Section Clash
   - Record Attendance includes Verify Assigned Teacher and Enrolled Students
8. Use standard UML use case notation:
   - Actors as stick figures
   - Use cases as horizontal ellipses
   - System boundary as a large rounded or rectangular container
   - Solid lines for actor associations
   - Dashed arrows for include relationships
9. Use a clean white or very light-gray canvas, dark navy headings, blue for students, green for teachers, orange for administrator actions, and red only for approval/rejection or conflict states.
10. Arrange the diagram neatly and avoid overlapping lines or labels.
11. Keep the title at the top: “Use Case Diagram — Smart Campus Management and Academic Portal.”
12. The diagram must look visually polished and professionally hand-designed in draw.io / diagrams.net style, not like plain generated text or a flowchart.

FINAL RESPONSE MUST BE ONLY THE IMAGE.
No Markdown, no description, no preface, no diagram source.
```

## Prompt 2: Class Diagram

```text
Create a professional UML class diagram for the Smart Campus Management and Academic Portal.

CRITICAL OUTPUT REQUIREMENT:
- Give me the diagram ONLY in image format.
- Create and provide one clean PNG image and, if possible, an SVG image.
- Do not give any textual explanation, Mermaid code, PlantUML code, XML, code block, or notes.
- The final image must look as if it was designed manually in draw.io / diagrams.net.
- Do not show a chatbot-style response or any surrounding interface.

PROJECT CONTEXT:
The system uses Next.js, React, TypeScript, Auth.js, Prisma, and PostgreSQL.

Create class boxes using proper UML notation. Include attributes and methods. Use one class for each core entity:

1. User
   Attributes: id, name, email, passwordHash, role, status, adminStatus, department, semester, rollNo, profile fields.
   Methods: login(), updateProfile(), changePassword(), uploadVerificationDocuments()

2. UserVerificationDocument
   Attributes: id, userId, documentType, filename, mimeType, content, createdAt.

3. EmailVerificationCode
   Attributes: id, userId, codeHash, expiresAt, attempts, sentAt.

4. PasswordResetToken
   Attributes: id, userId, tokenHash, expiresAt, createdAt.

5. Course
   Attributes: id, code, name, teacherId.
   Methods: createCourse(), updateCourse()

6. Section
   Attributes: id, name, department, program, batchPart, semester.
   Methods: viewTimetable(), getEnrollments()

7. Enrollment
   Attributes: id, studentId, sectionId.

8. Room
   Attributes: id, name, capacity.
   Methods: isAvailable()

9. TimetableSlot
   Attributes: id, courseId, sectionId, roomId, teacherId, dayOfWeek, slotNumber, startTime, endTime.
   Methods: save(), update(), delete(), checkClashes()

10. AvailabilitySlot
    Attributes: id, teacherId, dayOfWeek, startTime, endTime.
    Methods: addAvailability(), deleteAvailability(), validateAvailability()

11. Appointment
    Attributes: id, studentId, teacherId, date, startTime, endTime, status, note.
    Methods: request(), approve(), reject(), reschedule(), cancel()

12. Attendance
    Attributes: id, studentId, sectionId, timetableSlotId, courseCode, date, status, markedBy.
    Methods: loadRoster(), markAttendance(), updateAttendance(), calculatePercentage()

13. Announcement
    Attributes: id, title, message, department, semester, createdById, createdAt.
    Methods: publish(), delete()

14. Notification
    Attributes: id, userId, title, message, type, isRead, link, createdAt.
    Methods: create(), markAsRead(), markAllAsRead()

15. Deadline
    Attributes: id, courseId, title, type, dueDate.

Add important relationships and cardinalities:
- User has many TimetableSlots as primary teacher and may have many as co-teacher.
- User creates many Announcements.
- User receives many Notifications.
- User submits and receives role-based Appointments.
- User has one or more Verification Documents.
- Course belongs to one User/teacher and has many TimetableSlots.
- Section has many Enrollments and TimetableSlots.
- Student and Section are connected through Enrollment.
- TimetableSlot references Course, Section, Room, and User.
- TimetableSlot has many Attendance records.
- Section has many Attendance records.
- Appointment connects one Student and one Teacher.
- Teacher has many AvailabilitySlots.
- Course has many Deadlines.

VISUAL REQUIREMENTS:
- Use proper UML class boxes divided into name, attributes, and methods.
- Use solid association lines with standard multiplicities such as 1, 0..*, 1..*.
- Use a readable landscape layout.
- Group authentication classes, academic classes, and campus communication classes in separate visual zones.
- Use clean borders, consistent spacing, light fills, and navy text.
- Make the diagram look like a manually created draw.io UML class diagram.
- Keep the title at the top:
  “Class Diagram — Smart Campus Management and Academic Portal”

FINAL RESPONSE MUST BE ONLY THE IMAGE.
No Markdown, no description, no preface, no diagram source.
```

## Prompt 3: Activity Diagram

```text
Create a professional UML activity diagram for the “Student Appointment Booking Process” in the Smart Campus project.

CRITICAL OUTPUT REQUIREMENT:
- Give me the diagram ONLY in image format.
- Create and provide one clean PNG image and, if possible, an SVG image.
- Do not give any textual explanation, Mermaid code, PlantUML code, XML, code block, or notes.
- The final image must look as if it was designed manually in draw.io / diagrams.net.
- Do not show a chatbot-style response or any surrounding interface.

ACTIVITY STEPS:
1. Start
2. Student opens the appointment page
3. Student selects a teacher
4. Student selects date and time
5. Student enters an optional note
6. Student submits the request
7. System verifies student role and selected teacher
8. Decision: Are date and time valid?
9. If invalid: display validation errors and return to the appointment form
10. System checks whether the selected date is in the past
11. System loads teacher availability
12. Decision: Is the requested time inside the teacher’s available hours?
13. If not: reject the request and display an error
14. System checks overlapping active appointments for the teacher and student
15. Decision: Is a teacher or student double-booking detected?
16. If yes: reject the request
17. If no: check for overlap with the teacher’s teaching timetable
18. Decision: Does the appointment overlap a timetable class?
19. If yes: show a timetable conflict warning but do not block the booking
20. Create the appointment with PENDING status
21. Send a notification to the teacher
22. Teacher reviews the request
23. Decision: Approve, reject, or reschedule?
24. If approve: set status to APPROVED
25. If reject: set status to REJECTED
26. If reschedule: validate the new date/time and set status to RESCHEDULED
27. Send a notification to the student
28. Student views the updated status
29. End

Include three swimlanes:
- Student
- Smart Campus System
- Teacher

USE STANDARD UML ACTIVITY SYMBOLS:
- Solid start and end circles
- Rounded rectangles for actions
- Diamond decision nodes
- Solid directed arrows
- Clear labels for yes/no or approve/reject/reschedule branches
- A merge or join node where appropriate

VISUAL STYLE:
- White or light-gray canvas
- Blue swimlane for Student
- Green swimlane for Smart Campus System
- Orange swimlane for Teacher
- Red only for rejection or conflict states
- Clean connectors with no crossing where possible
- Title: “Activity Diagram — Student Appointment Booking Process”
- Professional draw.io / diagrams.net appearance

FINAL RESPONSE MUST BE ONLY THE IMAGE.
No Markdown, no description, no preface, no diagram source.
```

## Prompt 4: Sequence Diagram

```text
Create a professional UML sequence diagram for the “Creating and Validating a Timetable Slot” use case in Smart Campus.

CRITICAL OUTPUT REQUIREMENT:
- Give me the diagram ONLY in image format.
- Create and provide one clean PNG image and, if possible, an SVG image.
- Do not give any textual explanation, Mermaid code, PlantUML code, XML, code block, or notes.
- The final image must look as if it was designed manually in draw.io / diagrams.net.
- Do not show a chatbot-style response or any surrounding interface.

PARTICIPATING OBJECTS / ACTORS:
- Administrator or authorized Teacher
- Browser / Timetable UI
- Next.js Server Action
- Authentication / Authorization Helper
- Prisma ORM
- PostgreSQL Database

SEQUENCE STEPS:
1. The administrator opens the timetable management page.
2. The browser requests timetable data.
3. The server action loads courses, sections, rooms, teachers, and existing timetable slots.
4. Prisma queries PostgreSQL.
5. PostgreSQL returns the requested records.
6. The UI displays the timetable editor.
7. The administrator enters course, section, room, primary teacher, day, period, start time, and end time.
8. The administrator submits the slot.
9. The server action calls the role authorization helper.
10. Authorization helper verifies that the user is an approved administrator or permitted timetable editor.
11. The server action validates required fields and period range.
12. The server action verifies that the selected course, section, room, and teacher exist.
13. The server action verifies that the selected teacher is the assigned teacher of the course.
14. Prisma loads existing timetable slots for the selected day.
15. The server action runs room, teacher, and section clash detection.
16. Alternative path A — clash detected:
    - The server action returns a conflict message.
    - The UI displays the room/teacher/section conflict.
    - No database insert or update occurs.
17. Alternative path B — no clash:
    - The server action creates or updates a TimetableSlot.
    - Prisma executes the insert/update transaction.
    - PostgreSQL confirms the saved record.
    - The server action revalidates timetable-related pages.
    - The UI displays a success message.

Include:
- Vertical dashed lifelines
- Rectangular activation bars on relevant lifelines
- Synchronous arrows
- Return/dashed arrows
- A labeled alt fragment for “Clash Detected” versus “No Clash”
- Clear step numbering

VISUAL STYLE:
- Landscape orientation
- White or very light-gray canvas
- Navy actor boxes
- Blue UI lifeline
- Green server/action lifeline
- Orange database lifeline
- Red alternate conflict branch
- Green success branch
- Title: “Sequence Diagram — Create and Validate Timetable Slot”
- Professional draw.io / diagrams.net appearance

FINAL RESPONSE MUST BE ONLY THE IMAGE.
No Markdown, no description, no preface, no diagram source.
```

## Prompt 5: Data Flow Diagram

```text
Create a professional Data Flow Diagram for the Smart Campus Management and Academic Portal.

CRITICAL OUTPUT REQUIREMENT:
- Give me the diagram ONLY in image format.
- Create and provide one clean PNG image and, if possible, an SVG image.
- Do not give any textual explanation, Mermaid code, PlantUML code, XML, code block, or notes.
- The final image must look as if it was designed manually in draw.io / diagrams.net.
- Do not show a chatbot-style profile or any surrounding interface.

DIAGRAM LEVEL:
Create a combined Level 0 and labeled Level 1 context diagram. The result should clearly show the system boundary, external entities, processes, data flows, and data stores.

EXTERNAL ENTITIES:
- Student
- Teacher
- Administrator
- SMTP Email Provider

MAIN PROCESSES:
1. Authentication and Account Verification
2. Profile Management
3. Timetable Management and Viewing
4. Appointment Management
5. Attendance Management
6. Announcement and Notification Management
7. Campus Status Management

DATA STORES:
- D1: User and Verification Data
- D2: Course, Section, Enrollment, Room, and Timetable Data
- D3: Availability and Appointment Data
- D4: Attendance Data
- D5: Announcement and Notification Data
- D6: Password Reset and Email Verification Data

DATA FLOWS:
Student to system:
- Registration and verification documents
- Login credentials
- Profile updates
- Timetable view requests
- Attendance view requests
- Appointment requests and cancellations

Teacher to system:
- Login credentials
- Profile updates
- Availability slots
- Appointment decisions or reschedules
- Attendance records
- Announcement content

Administrator to system:
- Login credentials
- Account approval decisions
- Course, section, room, and timetable updates
- Announcement content

System to users:
- Authentication responses
- Timetable
- Attendance summary
- Appointment status
- Notifications
- Campus status
- Account verification status

System to SMTP provider:
- Verification emails
- Password reset emails
- Announcement emails

SMTP provider to system:
- Delivery or failure status

VISUAL REQUIREMENTS:
- External entities as rounded rectangles or labeled boxes.
- Processes as rounded rectangles or numbered circles with two-line labels.
- Data stores as open-ended rectangles or parallel-line containers.
- Data flows as directional arrows with concise labels.
- Use the standard DFD shape convention.
- Avoid overcrowding; organize flows into left-to-right or hierarchical layout.
- Use blue for student data, green for teacher data, orange for administrator data, red for email, and navy for core system boundaries.
- Group the PostgreSQL-backed data stores on the right side.
- Title: “Data Flow Diagram — Smart Campus Management and Academic Portal”
- Professional draw.io / diagrams.net appearance.

FINAL RESPONSE MUST BE ONLY THE IMAGE.
No Markdown, no description, no preface, no diagram source.
```

## Prompt 6: Entity Relationship Diagram

```text
Create a professional Entity Relationship Diagram for the Smart Campus Management and Academic Portal database.

CRITICAL OUTPUT REQUIREMENT:
- Give me the diagram ONLY in image format.
- Create and provide one clean PNG image and, if possible, an SVG image.
- Do not give any textual explanation, Mermaid code, PlantUML code, XML, code block, or notes.
- The final image must look as if it was designed manually in draw.io / diagrams.net.
- Do not show a chatbot-style response or any surrounding interface.

DATABASE CONTEXT:
Use the entities and relationships from a PostgreSQL/Prisma database.

ENTITIES AND IMPORTANT ATTRIBUTES:

1. User
   PK: id
   Fields: name, email (unique), passwordHash, role, status, adminStatus, department, semester, rollNo (unique), and profile fields.

2. UserVerificationDocument
   PK: id
   FK: userId
   Fields: documentType, filename, mimeType, content, createdAt.

3. EmailVerificationCode
   PK: id
   FK: userId
   Fields: codeHash, expiresAt, attempts, sentAt.

4. PasswordResetToken
   PK: id
   FK: userId
   Fields: tokenHash (unique), expiresAt, createdAt.

5. Course
   PK: id
   FK: teacherId
   Fields: code (unique), name.

6. Section
   PK: id
   Fields: name, department, program, batchPart, semester.

7. Enrollment
   PK: id
   FKs: studentId, sectionId
   Unique rule: one student can only enroll once in the same section.

8. Room
   PK: id
   Fields: name (unique), capacity.

9. TimetableSlot
   PK: id
   FKs: courseId, sectionId, roomId, teacherId
   Fields: dayOfWeek, slotNumber, startTime, endTime.
   Relationship: primary teacher and co-teachers may be linked to one slot.

10. AvailabilitySlot
    PK: id
    FK: teacherId
    Fields: dayOfWeek, startTime, endTime.

11. Appointment
    PK: id
    FKs: studentId, teacherId
    Fields: date, startTime, endTime, status, note.

12. Attendance
    PK: id
    FKs: studentId, sectionId, timetableSlotId, markedBy
    Fields: courseCode, date, status.
    Unique rule: one student, one timetable slot, and one date can only have one attendance record.

13. Announcement
    PK: id
    FK: createdById
    Fields: title, message, department, semester, createdAt.

14. Notification
    PK: id
    FK: userId
    Fields: title, message, type, isRead, link, createdAt.

15. Deadline
    PK: id
    FK: courseId
    Fields: title, type, dueDate.

KEY RELATIONS AND CARDINALITIES:
- User (1) to VerificationDocument (0..*)
- User (1) to EmailVerificationCode (0..1)
- User (1) to PasswordResetToken (0..*)
- User (1) to Course (0..*)
- Course (1) to TimetableSlot (0..*)
- Section (1) to Enrollment (0..*)
- Student/User (1) to Enrollment (0..*)
- Section (1) to TimetableSlot (0..*)
- Room (1) to TimetableSlot (0..*)
- User/Teacher (1) to TimetableSlot (0..*), plus many-to-many co-teachers
- Teacher (1) to AvailabilitySlot (0..*)
- Student (1) and Teacher (1) to Appointment (0..*)
- Student (1) to Attendance (0..*)
- Section (1) to Attendance (0..*)
- TimetableSlot (1) to Attendance (0..*)
- User (1) to Announcement (0..*)
- User (1) to Notification (0..*)
- Course (1) to Deadline (0..*)

VISUAL REQUIREMENTS:
- Use Chen-style or Crow’s Foot ER notation consistently.
- Clearly mark PK and FK attributes.
- Use entity boxes with attribute lists.
- Use Crow’s Foot relationship lines and exact cardinalities.
- Highlight unique constraints and unique keys.
- Use a landscape layout.
- Group authentication entities, academic entities, appointment entities, and communication entities visually.
- Use navy for entity headings, blue for identity and authentication entities, green for academic entities, orange for appointment entities, and red only for communication or warning entities.
- Title: “Entity Relationship Diagram — Smart Campus Management and Academic Portal”
- Make the diagram look like a manually designed draw.io / diagrams.net entity relationship diagram.

FINAL RESPONSE MUST BE ONLY THE IMAGE.
No Markdown, no description, no preface, no diagram source.
```
