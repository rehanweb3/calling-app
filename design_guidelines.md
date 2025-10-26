# Design Guidelines: Modern Calling & Messaging App

## Design Approach

**Reference-Based Approach** drawing from WhatsApp, Signal, and Telegram's proven messaging interfaces, emphasizing clarity, speed, and familiar patterns while maintaining a modern aesthetic.

---

## Core Design Principles

1. **Information Density First**: Maximize visible conversations and messages without clutter
2. **Instant Recognition**: Users should immediately understand every UI element's purpose
3. **Conversation Focus**: Design disappears when chatting - messages are the hero
4. **Speed Perception**: Visual feedback for every action, minimal loading states

---

## Typography System

**Primary Font**: Inter or System UI (-apple-system, BlinkMacSystemFont)
**Fallback**: Native system fonts for maximum performance

### Hierarchy:
- **App Header**: text-base font-semibold (16px, 600 weight)
- **Contact Names**: text-base font-medium (16px, 500 weight)
- **Message Text**: text-sm font-normal (14px, 400 weight)
- **Timestamps**: text-xs font-normal (12px, 400 weight)
- **Status Text**: text-xs font-medium (12px, 500 weight)
- **Button Labels**: text-sm font-medium (14px, 500 weight)

---

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 3, 4, 6, 8** exclusively
- Micro spacing (gaps, padding): p-2, gap-2
- Component spacing: p-4, m-4
- Section spacing: p-6, gap-6
- Large separations: p-8, my-8

### Core Layout Structure:

**Desktop (1024px+)**: Two-panel split layout
- Left Panel: 360px fixed width (contacts/chat list)
- Right Panel: flex-1 (active chat/empty state)
- No max-width container - full viewport utilization

**Tablet (768px-1023px)**: Conditional single panel
- Show chat list OR active chat (not both)
- Smooth slide transitions between views

**Mobile (<768px)**: Stack navigation
- Full-width chat list as default
- Full-width chat on contact selection
- Back button returns to chat list

---

## Component Library

### 1. Authentication Screens (Sign Up/Login)

**Layout**: Centered card on plain background
- Card: max-w-md, p-8, rounded-lg
- Form inputs: Full width, h-12, rounded-lg, px-4
- Input spacing: gap-4 between fields
- Button: w-full, h-12, rounded-lg, font-medium
- Toggle link (sign up/login): text-sm, mt-6, text-center

**Form Structure**:
- Logo/app name: mb-8, text-2xl, font-bold, text-center
- Input groups: space-y-4
- Each input includes subtle border focus states
- Error messages: text-xs, mt-2 below input

### 2. Chat List Panel (Left Side)

**Header Section**: h-16, px-4, flex items-center justify-between
- App title/logo: text-lg font-semibold
- Search icon button: w-10, h-10, rounded-full
- Add contact button (+): w-10, h-10, rounded-full, absolute bottom-6 right-6

**Contact List Items**: h-20, px-4, flex items-center gap-3
- Avatar: w-12, h-12, rounded-full
- Content area: flex-1
  - Name: text-base font-medium, truncate
  - Last message: text-sm, truncate, mt-1
- Right metadata:
  - Timestamp: text-xs
  - Unread badge: w-6, h-6, rounded-full (if present)
  - Online indicator: w-3, h-3, rounded-full, absolute bottom-0 right-0 on avatar

**Hover/Active States**:
- Subtle background change on hover
- Active chat: slightly emphasized background

### 3. Chat Screen (Right Panel)

**Header Bar**: h-16, px-6, flex items-center justify-between
- Back button (mobile only): w-10, h-10
- Contact info section: flex items-center gap-3
  - Avatar: w-10, h-10, rounded-full
  - Name + online status: text-base font-medium, text-xs below
- Call button: w-10, h-10, rounded-full, with phone icon

**Message Area**: flex-1, overflow-y-auto, px-6, py-4
- Date separators: text-center, text-xs, py-4, font-medium
- Message bubbles: max-w-md (65% viewport), mb-3
  - Sent messages: ml-auto, rounded-2xl rounded-br-sm, px-4, py-2
  - Received messages: mr-auto, rounded-2xl rounded-bl-sm, px-4, py-2
  - Message text: text-sm
  - Timestamp: text-xs, mt-1, flex items-center gap-1
  - Read receipts: w-4, h-4 icon

**Message Input**: h-16, px-4, flex items-center gap-2
- Input field: flex-1, h-12, rounded-full, px-6
- Send button: w-10, h-10, rounded-full (enabled when text present)

### 4. Voice Call Interface

**Full-Screen Overlay**: Fixed, w-full, h-full, z-50
- Contact info: text-center, mt-24
  - Avatar: w-32, h-32, rounded-full, mx-auto
  - Name: text-2xl, font-semibold, mt-6
  - Call status: text-base, mt-2

**Call Controls**: Absolute bottom-12, centered
- Buttons in horizontal row: gap-8
  - Mute/unmute: w-16, h-16, rounded-full
  - End call: w-20, h-20, rounded-full (larger, prominent)
  - Speaker: w-16, h-16, rounded-full
- Icons: w-6, h-6 within buttons

**Incoming Call**: Slide-up card from bottom, h-48
- Compact version with accept/reject buttons
- Accept: rounded-full, px-8, py-3
- Reject: rounded-full, px-8, py-3
- Buttons side-by-side with gap-4

### 5. Add Contact Modal

**Overlay**: Fixed, backdrop blur effect
**Modal Card**: max-w-md, p-6, rounded-xl, mx-4
- Title: text-xl, font-semibold, mb-6
- Email input: w-full, h-12, rounded-lg, px-4, mb-4
- Button row: flex gap-3, mt-6
  - Cancel: flex-1, h-12, rounded-lg
  - Add: flex-1, h-12, rounded-lg

### 6. Empty States

**No Chats Selected**: Centered in right panel
- Icon: w-24, h-24, mx-auto, mb-6
- Text: text-lg, font-medium
- Subtext: text-sm, mt-2

**No Contacts**: Centered in chat list
- Illustration space: w-48, h-48
- CTA button: mt-6

---

## Interactive Patterns

**Transitions**: 200ms ease-in-out for all state changes
**Focus States**: 2px outline offset on keyboard navigation
**Loading States**: Skeleton screens matching component dimensions
**Scroll Behavior**: Smooth scrolling, auto-scroll to latest message
**Typing Indicators**: Three animated dots, h-8, px-4, py-2

---

## Responsive Behavior

**Breakpoints**:
- Mobile: <768px - Stack views, full-width components
- Tablet: 768px-1023px - Conditional panels
- Desktop: 1024px+ - Two-panel layout

**Touch Targets**: Minimum 44x44px for all interactive elements
**Swipe Gestures**: Swipe right on mobile to return from chat to list

---

## Accessibility

- ARIA labels on all icon buttons
- Keyboard navigation throughout (Tab, Enter, Escape)
- Screen reader announcements for new messages
- High contrast text ratios maintained
- Focus visible indicators on all interactive elements

---

## Images

**No hero images needed** - This is a utility app focused on function
**Avatar Placeholders**: Generated initials in circular containers for users without profile pictures
**Empty State Icons**: Simple line icons for "no chats" and "no contacts" states