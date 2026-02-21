# Falcon AI Broker Communication System - Patent Documentation

**Документ создан:** 01.12.2024

## Описание

Интеллектуальная система коммуникации с freight brokers через Gmail API, включающая OAuth2 authentication, automatic bid email generation, smart sender selection (3-tier fallback), message threading, и complete communication history tracking с multi-tenant support.

---

## ТЕХНИЧЕСКАЯ ИНФОРМАЦИЯ

**Назначение программы:**  
Автоматизированная система коммуникации с freight brokers через Gmail API с intelligent sender selection, email threading, и полным audit trail

**Тип используемой ЭВМ:**  
Web-платформа (Linux/NixOS), Gmail API OAuth2 integration

**Объем программы:** 0.32 МБ

**Язык программирования:** TypeScript 5.0+

**Состав программы:**
- `gmail-send-service.ts` (248 строк) - Gmail API email sending service
- `gmail-auth-routes.ts` (156 строк) - OAuth2 authentication flow
- `gmail-read-service.ts` (189 строк) - Email parsing и offer creation
- `broker-messaging-routes.ts` (124 строк) - Communication history API

**Дополнительные зависимости:**
- googleapis (Gmail API v1)
- google-auth-library (OAuth2 client)
- @google/generative-ai (Email parsing fallback)
- Express.js 4.18+
- PostgreSQL (message history storage)

---

## Функциональные возможности

### 1. Multi-Tenant Gmail OAuth2 Integration
- OAuth2 authentication flow для 14+ organizations
- Token management с automatic refresh
- Secure credential storage в PostgreSQL
- Per-organization Gmail account configuration
- Token expiration monitoring и re-auth workflow

### 2. Smart Sender Email Selection (3-Tier Fallback)
- **Tier 1:** Dispatcher personal email (если authenticated)
- **Tier 2:** Organization default email (если configured)
- **Tier 3:** System fallback email
- Automatic fallback при authentication failures
- Audit logging sender selection decisions

### 3. Automatic Bid Email Generation
- Professional email templates с organization branding
- Dynamic content: route details, pricing, vehicle info
- Custom signatures per organization
- Optional custom notes от dispatcher
- Gmail threading support (In-Reply-To headers)

### 4. Broker Message History Tracking
- Complete communication audit trail
- Message threading (связь с original offer email)
- Bidirectional tracking (incoming + outgoing)
- Search и filtering capabilities
- Organization-level data isolation

### 5. Email Reading & Auto-Offer Creation
- Gmail label filtering ("falcon/offers")
- Two-tier parsing (Regex + Gemini AI)
- Automatic geocoding и distance calculation
- Duplicate detection
- Unread email processing

---

## Архитектура

```
┌──────────────────────────────────────────────────┐
│      BROKER COMMUNICATION SYSTEM                  │
├──────────────────────────────────────────────────┤
│                                                   │
│   Gmail Account (per organization)                │
│          │                                        │
│          ▼                                        │
│   ┌────────────────────┐                         │
│   │  OAuth2 Flow        │                         │
│   │  /api/gmail/auth    │                         │
│   │  /api/gmail/callback│                         │
│   └─────────┬───────────┘                         │
│             │                                     │
│             ▼                                     │
│   ┌────────────────────┐                         │
│   │  Token Storage      │                         │
│   │  (PostgreSQL)       │                         │
│   │  • access_token     │                         │
│   │  • refresh_token    │                         │
│   │  • expiry_date      │                         │
│   └─────────┬───────────┘                         │
│             │                                     │
│   ┌─────────┴──────────┬──────────────┐          │
│   ▼                    ▼              ▼          │
│ ┌──────────┐   ┌──────────────┐  ┌─────────┐   │
│ │ Read     │   │ Send Bid     │  │ Track   │   │
│ │ Emails   │   │ Emails       │  │ History │   │
│ │          │   │              │  │         │   │
│ │ • Label  │   │ • Smart      │  │ • Thread│   │
│ │   filter │   │   sender     │  │   support│   │
│ │ • Parse  │   │ • Template   │  │ • Search│   │
│ │ • Create │   │ • Sign       │  │         │   │
│ │   offers │   │              │  │         │   │
│ └──────────┘   └──────────────┘  └─────────┘   │
│                                                   │
└──────────────────────────────────────────────────┘
```

---

## Лицензия

**License:** Proprietary  
**Copyright © 2024 FalconAI L.L.C-FZ**  
All Rights Reserved.

---

## ПРАВООБЛАДАТЕЛЬ И АВТОР

**Правообладатель:**  
FalconAI L.L.C-FZ  
Meydan Grandstand, 6th floor, Meydan Road, Nad Al Sheba, Dubai, U.A.E.

**Автор:**  
Safarov Zafar Ziyadullaevich  
4299 Hawk Cir, Doylestown, PA 18902, USA

**Лицензия:**  
Proprietary  
Copyright © 2024 FalconAI L.L.C-FZ  
All Rights Reserved.
