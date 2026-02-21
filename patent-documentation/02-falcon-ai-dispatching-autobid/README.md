# Falcon AI Dispatching & Auto-Bid System - Patent Documentation

**Документ создан:** 01.12.2024

## Описание

Интеллектуальная система автоматического диспетчирования и создания ставок для транспортной логистики. Система использует proximity analysis (формула Haversine), экономические расчеты, Gemini AI анализ и автоматическую отправку email-ставок брокерам для оптимизации процесса dispatch и максимизации прибыльности перевозок.

---

## ТЕХНИЧЕСКАЯ ИНФОРМАЦИЯ

**Назначение программы:**  
Автоматизированная система диспетчирования с proximity-based vehicle matching, экономическим анализом и auto-bid workflow для freight logistics

**Тип используемой ЭВМ:**  
Web-платформа (Linux/NixOS), кросс-платформенный доступ через браузер (Windows, macOS, Linux, iOS, Android)

**Объем программы:** 0.25 МБ

**Язык программирования:** TypeScript 5.0+

**Состав программы:**
- `auto-dispatch-service.ts` (458 строк) - Автоматический dispatch orchestrator
- `unified-pricing-engine.ts` (342 строк) - Unified pricing calculation engine v2.0
- `economic-calculator.ts` (267 строк) - Economic analysis и margin calculations
- `proximity-analyzer.ts` (189 строк) - Haversine-based vehicle proximity analysis

**Дополнительные зависенции:**
- @google/generative-ai (Gemini 1.5 Pro для economic insights)
- Express.js 4.18+
- Drizzle ORM 0.29+
- Nodemailer (для отправки bid emails)
- PostgreSQL (Neon-backed)

---

## Функциональные возможности

### 1. Automated Intelligent Dispatch
- Автоматическая оркестрация всего dispatch процесса
- Proximity analysis для поиска ближайших доступных транспортных средств
- Vehicle matching на основе типа груза и требований
- Economic feasibility analysis перед созданием bid
- Multi-bid creation для нескольких транспортных средств

### 2. Proximity-Based Vehicle Matching
- Haversine formula для точного расчета расстояний
- Real-time GPS position tracking
- Фильтрация по availability status и vehicle type
- Ranking по deadhead distance (ближайший = лучший)
- Support для manual GPS override

### 3. Unified Pricing Engine v2.0
- Двухуровневая система расчета: baseline + AI recommendations
- Учет deadhead costs (empty miles до pickup)
- Distance-based rate calculation ($3.49-$0.66 per mile)
- Weight adjustments и special requirements surcharges
- Minimum guaranteed payments для водителей

### 4. Economic Analysis & Margin Management
- Автоматический расчет margin (broker profit)
- Configurable margin targets (default: 8-12%)
- Margin health assessment (EXCELLENT/GOOD/FAIR/POOR)
- ROI calculations для каждого bid
- Profitability forecasting

### 5. Auto-Bid Email Workflow
- Автоматическая генерация professional bid emails
- Smart sender selection (dispatcher email или org fallback)
- Custom email signatures per organization
- Gmail API integration для отправки
- Bid tracking и broker response monitoring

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
