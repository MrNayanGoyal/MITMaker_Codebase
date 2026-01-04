1. Project Overview
Objective
Build a mobile productivity app that helps users overcome procrastination by:
generating a single, small first step to start a task, and
optionally enforcing focus by blocking distracting apps until progress is verified.

Core Technologies
Expo React Native (Mobile Frontend – iOS & Android)
Supabase (Backend, Authentication, User Data)
AI API (DeepSeek – step generation & proof verification)
RevenueCat (Payments & Subscriptions)
Key Differentiators
Focus on task initiation, not planning
AI generates only the first actionable step
Optional Lock-In Mode that restricts distracting apps
Proof-based task completion using AI verification

2. Functional Requirements
2.1 Authentication (Supabase)
User Signup
Email + password authentication
Validation handled by Supabase Auth
User Login
Persistent session using secure tokens
Logout
Clear session and return to onboarding screen
Error Handling
Display authentication errors (invalid credentials, network errors)

2.2 Task Input & First Step Generation
Task Input
User provides:
Task description (free text)
Available time (5, 10, or 15 minutes)

First Step Generation (AI)
AI generates one first step only

Step must:
Be concrete and actionable
Be achievable within the selected time window
Avoid planning language (e.g., “outline”, “research”, “decide”)
Output displayed immediately after submission
UX Constraints
No full task breakdown shown by default
No dashboards or task lists required for MVP

2.3 Lock-In Mode (Optional)
Activation
User may toggle Lock-In Mode before starting
Lock-In Mode may be gated behind a paid subscription
App Blocking Rules

Block:
Social media apps (Instagram, TikTok, Snapchat, Facebook)
Games

Do NOT block:
Messaging apps
Educational platforms (e.g., Canvas)
Productivity or work-related apps

Blocking must rely on OS-level permissions where available
Lock Duration

Lock remains active until:
The first step is completed, OR
The full task is completed

2.4 Task Completion Verification
Proof Submission

User uploads:
Photo or scan of completed work
Camera access required
AI Verification
AI model evaluates proof for plausibility

Output:
Pass (task/step reasonably completed)
Fail (proof does not match task)
System prioritizes reasonable validation over perfect accuracy

2.5 Payments & Subscriptions (RevenueCat)
Free Tier
Task input
First step generation
Paid Tier
Access to Lock-In Mode

Subscription handling:
RevenueCat Checkout
Subscription status synced with user account
App must verify subscription status before enabling Lock-In Mode

3. Technical Specifications
3.1 Backend (Supabase)
Database Tables
users
id
email
created_at
tasks
id
user_id
task_description
time_limit
created_at
lock_sessions
id
user_id
task_id
is_active
started_at
completed_at
subscriptions
user_id
revenueCat_customer_id
revenueCat_subscription_id
status
Row-Level Security (RLS) enabled on all user-owned tables.

3.2 AI API Integration
First Step Generation

Input:
Task description
Time constraint

Output:
One actionable step

Prompting must emphasize:
Minimal effort
Immediate action
Psychological momentum
Proof Verification

Input:
Image (proof)
Original task text

Output:
Pass / Fail decision
Short explanation

3.3 Component Architecture
AuthStack
LoginScreen
SignupScreen
MainStack
TaskInputScreen
FirstStepScreen
LockInConfirmationScreen
LockInActiveScreen
CompletionResultScreen
Shared Components
PrimaryButton
TimerComponent
ProofUploadComponent

4. Non-Functional Requirements
Performance
First step generation response < 3 seconds
App launch < 2 seconds
Security
API keys stored securely
Stripe webhooks validated
Supabase RLS enforced
Accessibility
Readable font sizes
Clear button labels
Minimal cognitive load
Error Handling
Network failures gracefully handled
AI failures fallback with retry option

5. Development Milestones
Phase 1 – Core Flow (3–4 days)
Expo setup
Task input
First step generation (mock or real AI)

Phase 2 – Lock-In Mode (3 days)
Lock toggle
Timer-based enforcement
UI restrictions

Phase 3 – AI Proof Verification (2 days)
Image upload
AI validation

Phase 4 – Payments & Auth (2 days)
Supabase auth
RevenueCat subscription gating
Phase 5 – Polish & Validation (1–2 days)
UI refinement
Reddit-ready MVP

6. Risk Management
Risk: App blocking limitations (iOS)
Mitigation: Start with partial blocking and user-consented focus enforcement
Risk: AI verification false negatives
Mitigation: Allow retries and manual override thresholds
Risk: Subscription friction
Mitigation: Keep first-step feature free to build trust

7. Appendix
Expo Docs: https://docs.expo.dev
Supabase Docs: https://supabase.com/docs
RevenueCat Docs: https://www.revenuecat.com/docs
Deepseek Docs: https://api-docs.deepseek.com/
Apple IOS Screen Time Docs: https://developer.apple.com/documentation/screentimeapidocumentation