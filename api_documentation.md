# Chat Application - API Specification

This documentation describes the HTTP REST API and WebSocket events for the Take-Home Chat Application. 

* **REST Base URL**: `https://frontend-task-chatapp.onrender.com/api`
* **WebSocket URL**: `https://frontend-task-chatapp.onrender.com` (Socket.io listens at the root)

---

## Table of Contents
1. [Authentication & Session](#1-authentication--session)
2. [User Management](#2-user-management)
3. [Conversations](#3-conversations)
4. [Messages](#4-messages)
5. [Groups Administration](#5-groups-administration)
6. [System Health Check](#6-system-health-check)
7. [WebSocket (Socket.io) Real-time API](#7-websocket-socketio-real-time-api)

---

## Authorization Header

For all endpoints except `/auth/login` and `/health`, you must supply the JWT token received during login:

```http
Authorization: Bearer <your_jwt_token>
```

---

## 1. Authentication & Session

### 1.1 Login or Register
One endpoint handles both user login and automatic registration. If the phone number is new to the database, a new user profile is created automatically; otherwise, the user logs into their existing account.

* **URL**: `/auth/login`
* **Method**: `POST`
* **Headers**: `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "phone": "+15551111111",
    "name": "John Doe"
  }
  ```
* **Success Response (Code 200/201)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "6a8827fde5d6aac97521e494",
      "name": "John Doe",
      "phone": "+15551111111",
      "createdAt": "2026-08-21T10:27:09.013Z"
    }
  }
  ```
* **Error Response (Code 400)**:
  ```json
  {
    "error": {
      "message": "Validation failed",
      "code": "VALIDATION_ERROR",
      "details": [
        {
          "path": "phone",
          "message": "Phone number is required"
        }
      ]
    }
  }
  ```

### 1.2 Get Current User
Retrieves the logged-in user's profile info based on the provided authorization token. Useful for restoring a session on reload.

* **URL**: `/auth/me`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>`
* **Success Response (Code 200)**:
  ```json
  {
    "_id": "6a8827fde5d6aac97521e494",
    "name": "John Doe",
    "phone": "+15551111111",
    "createdAt": "2026-08-21T10:27:09.013Z"
  }
  ```

---

## 2. User Management

### 2.1 Search Users
Allows searching other registered users in the system by their name or phone number.

* **URL**: `/users/search`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>`
* **Query Parameters**:
  * `q` (string, Required): The search query (name or phone number prefix).
* **Success Response (Code 200)**:
  ```json
  [
    {
      "_id": "6a8827fde5d6aac97521e499",
      "name": "Jane Smith",
      "phone": "+15552222222"
    }
  ]
  ```

---

## 3. Conversations

### 3.1 List Conversations
Lists all conversations (both 1-to-1 direct chats and group chats) that the authenticated user is currently a member of.

* **URL**: `/conversations`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>`
* **Success Response (Code 200)**:
  ```json
  [
    {
      "_id": "6a882819e5d6aac97521e4cb",
      "type": "direct",
      "lastMessage": {
        "text": "Hello, Jane! This is a test.",
        "sender": "6a8827fde5d6aac97521e494",
        "createdAt": "2026-08-22T04:25:03.770Z"
      },
      "updatedAt": "2026-08-22T04:25:03.770Z",
      "participant": {
        "_id": "6a8827fde5d6aac97521e499",
        "name": "Jane Smith",
        "phone": "+15552222222"
      }
    },
    {
      "_id": "6a8924fde5d6aac97526e2ce",
      "type": "group",
      "name": "The Dream Team",
      "createdBy": "6a8827fde5d6aac97521e494",
      "admins": [
        "6a8827fde5d6aac97521e494"
      ],
      "participants": [
        {
          "_id": "6a8827fde5d6aac97521e494",
          "name": "John Doe",
          "phone": "+15551111111"
        },
        {
          "_id": "6a8827fde5d6aac97521e499",
          "name": "Jane Smith",
          "phone": "+15552222222"
        },
        {
          "_id": "6a882830e5d6aac97521e503",
          "name": "Alice Johnson",
          "phone": "+15553333333"
        }
      ],
      "lastMessage": {},
      "updatedAt": "2026-08-22T04:26:37.915Z"
    }
  ]
  ```

### 3.2 Start a Direct Conversation
Initializes a new direct conversation with another user, or opens the existing conversation if one already exists between the two users.

* **URL**: `/conversations`
* **Method**: `POST`
* **Headers**: 
  * `Authorization: Bearer <token>`
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "userId": "6a8827fde5d6aac97521e499"
  }
  ```
* **Success Response (Code 200/201)**:
  ```json
  {
    "_id": "6a882819e5d6aac97521e4cb",
    "type": "direct",
    "participant": {
      "_id": "6a8827fde5d6aac97521e499",
      "name": "Jane Smith",
      "phone": "+15552222222"
    },
    "createdAt": "2026-08-21T10:27:39.400Z",
    "updatedAt": "2026-08-21T10:27:39.400Z"
  }
  ```

---

## 4. Messages

### 4.1 Get Message History
Retrieves paginated message history for a specific conversation. Messages are ordered **newest first** (descending order).

* **URL**: `/conversations/{id}/messages`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>`
* **Query Parameters**:
  * `limit` (integer, Optional, default: 20): Maximum number of messages to return.
  * `before` (string, Optional): Message ID cursor. Fetches the page of messages sent prior to the message with this ID.
* **Success Response (Code 200)**:
  ```json
  {
    "messages": [
      {
        "_id": "6a89249fe5d6aac97526df34",
        "conversation": "6a882819e5d6aac97521e4cb",
        "sender": "6a8827fde5d6aac97521e494",
        "text": "Hello, Jane! This is a test.",
        "createdAt": "2026-08-22T04:25:03.770Z"
      },
      {
        "_id": "6a8839c1e5d6aac97521ff10",
        "conversation": "6a882819e5d6aac97521e4cb",
        "sender": "6a8827fde5d6aac97521e494",
        "text": "Hello User B over socket!",
        "createdAt": "2026-08-21T11:42:57.891Z"
      }
    ],
    "hasMore": false
  }
  ```

### 4.2 Send a Message
Sends a text message to a conversation. 

* **URL**: `/messages`
* **Method**: `POST`
* **Headers**: 
  * `Authorization: Bearer <token>`
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "conversationId": "6a882819e5d6aac97521e4cb",
    "text": "Hello, this is a REST message!"
  }
  ```
* **Success Response (Code 201)**:
  ```json
  {
    "_id": "6a89255fe5d6aac97526e3ff",
    "conversation": "6a882819e5d6aac97521e4cb",
    "sender": "6a8827fde5d6aac97521e494",
    "text": "Hello, this is a REST message!",
    "createdAt": "2026-08-22T04:28:15.110Z"
  }
  ```

---

## 5. Groups Administration

### 5.1 Create a Group
Creates a multi-user group chat. The creator is automatically added and designated as the first group admin.
*Note: A group conversation requires at least 3 total members (meaning you must provide at least 2 other participant IDs).*

* **URL**: `/conversations/group`
* **Method**: `POST`
* **Headers**: 
  * `Authorization: Bearer <token>`
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "name": "The Dream Team",
    "participantIds": [
      "6a8827fde5d6aac97521e499",
      "6a882830e5d6aac97521e503"
    ]
  }
  ```
* **Success Response (Code 201)**:
  ```json
  {
    "_id": "6a8924fde5d6aac97526e2ce",
    "type": "group",
    "name": "The Dream Team",
    "createdBy": "6a8827fde5d6aac97521e494",
    "admins": [
      "6a8827fde5d6aac97521e494"
    ],
    "participants": [
      {
        "_id": "6a8827fde5d6aac97521e494",
        "name": "John Doe",
        "phone": "+15551111111"
      },
      {
        "_id": "6a8827fde5d6aac97521e499",
        "name": "Jane Smith",
        "phone": "+15552222222"
      },
      {
        "_id": "6a882830e5d6aac97521e503",
        "name": "Alice Johnson",
        "phone": "+15553333333"
      }
    ],
    "createdAt": "2026-08-22T04:26:37.915Z",
    "updatedAt": "2026-08-22T04:26:37.915Z"
  }
  ```

### 5.2 Add Members to a Group (Admin Only)
Adds one or more users to a group.

* **URL**: `/conversations/{id}/participants`
* **Method**: `POST`
* **Headers**: 
  * `Authorization: Bearer <token>`
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "userIds": [
      "6a885720e5d6aac97522508d"
    ]
  }
  ```
* **Success Response (Code 200)**: Returns the updated group conversation object.

### 5.3 Remove a Member or Leave Group
Removes a member from the group. If the ID matches the current authenticated user's ID, the user leaves the group.
*(Note: Removing members is restricted to group admins only).*

* **URL**: `/conversations/{id}/participants/{userId}`
* **Method**: `DELETE`
* **Headers**: `Authorization: Bearer <token>`
* **Success Response (Code 200)**: Returns the updated group conversation object.

### 5.4 Promote a Member to Admin (Admin Only)
Grants admin rights to another group participant.

* **URL**: `/conversations/{id}/admins`
* **Method**: `POST`
* **Headers**: 
  * `Authorization: Bearer <token>`
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "userId": "6a8827fde5d6aac97521e499"
  }
  ```
* **Success Response (Code 200)**: Returns the updated group conversation object.

### 5.5 Rename Group (Admin Only)
Renames a group chat.

* **URL**: `/conversations/{id}`
* **Method**: `PATCH`
* **Headers**: 
  * `Authorization: Bearer <token>`
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "name": "Super Dream Team"
  }
  ```
* **Success Response (Code 200)**: Returns the updated group conversation object.

---

## 6. System Health Check

Returns the health status of the deployment.
*Note: Due to a discrepancy in the original Swagger documentation, `/api/health` returns a 404 error. The actual endpoint is exposed at the root level `/health`.*

* **URL**: `https://frontend-task-chatapp.onrender.com/health` (Root URL path)
* **Method**: `GET`
* **Security**: None (Public)
* **Success Response (Code 200)**:
  ```json
  {
    "status": "ok"
  }
  ```

---

## 7. WebSocket (Socket.io) Real-time API

Real-time message synchronization and group changes are handled via Socket.io connected to the root domain.

### 7.1 Connection and Handshake
Connect to the root origin `https://frontend-task-chatapp.onrender.com`. During the handshake, pass the user's JWT token in the `auth` property:

```javascript
import { io } from "socket.io-client";

const socket = io("https://frontend-task-chatapp.onrender.com", {
  auth: {
    token: "your_jwt_token_here"
  }
});
```

### 7.2 Server-to-Client Events (Listening)

#### `message:new`
Fires when any new message is sent to a conversation you are a member of.
> **Schema Difference warning**: The payload keys and date formats differ from the REST responses. Normalization is required in frontend client code.

* **Payload Format**:
  ```json
  {
    "id": "6a8924e8e5d6aac97526e1ad",
    "conversation": "6a882819e5d6aac97521e4cb",
    "sender": "6a8827fde5d6aac97521e494",
    "text": "Hello Jane! This message was sent via REST by John.",
    "createdAt": 1787372776439
  }
  ```
  *(Difference: Key is `id` instead of `_id`, and `createdAt` is a Unix timestamp in milliseconds instead of an ISO-8601 string).*

#### `conversation:updated`
Fires when a group conversation you are in is modified (created, renamed, members added/removed, or member promoted to admin).

* **Payload Format**: Returns the complete, updated group conversation object (as documented in `/conversations` list).

### 7.3 Client-to-Server Events (Sending)

#### `message:send`
Sends a message to a conversation. 
*(Note: It is recommended to use the HTTP REST `POST /messages` endpoint for reliable response handling, and use this event only if low latency is critical).*

* **Payload Format**:
  ```json
  {
    "conversationId": "6a882819e5d6aac97521e4cb",
    "text": "Hello from socket.io client!"
  }
  ```
* **Acknowledgement Callback**: An optional callback returning `{ ok: true }` upon delivery.
