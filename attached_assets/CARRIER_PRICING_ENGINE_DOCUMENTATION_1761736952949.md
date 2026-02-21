# Carrier Pricing Engine - Documentation
## Простой ценовой движок для перевозчиков (без маржи брокера)

---

## 📋 Описание

Это упрощённый ценовой движок, который рассчитывает **прямую цену для перевозчика** без маржи брокера.
Расчёт основан на:
- Реальном расстоянии маршрута (мили)
- Типе транспорта
- Весе груза
- Дополнительных услугах (холодильник, срочность, хрупкость, опасные грузы)

---

## 🚀 Быстрый старт

### 1. Создайте новый Replit проект (Python)

### 2. Создайте файл `carrier_pricing.py`:

```python
"""
Carrier Pricing Engine - Simple pricing without broker margin
Calculates direct carrier prices based on distance, vehicle type, and cargo requirements
"""

import math

class CarrierPricingEngine:
    """Simple pricing engine for carriers"""
    
    def __init__(self):
        # Базовые ставки перевозчиков за милю (обновлено август 2025)
        self.base_rates = {
            'CARGO_VAN': 1.20,        # Фургон: $1.20/миля
            'BOX_TRUCK': 1.20,        # Коробка: $1.20/миля
            'SMALL_STRAIGHT': 1.40,   # Малый straight: $1.40/миля
            'LARGE_STRAIGHT': 1.70,   # Большой straight: $1.70/миля
            'TRACTOR_TRAILER': 2.10   # Полуприцеп: $2.10/миля
        }
        
        # Минимальная гарантированная оплата за выезд
        self.minimum_payment = {
            'CARGO_VAN': 500,        # $500 минимум
            'BOX_TRUCK': 700,        # $700 минимум
            'SMALL_STRAIGHT': 700,   # $700 минимум
            'LARGE_STRAIGHT': 900,   # $900 минимум
            'TRACTOR_TRAILER': 950   # $950 минимум
        }
    
    def calculate_price(self, distance_miles, vehicle_type='CARGO_VAN', weight_lbs=3500, 
                       requires_refrigeration=False, is_urgent=False, 
                       is_fragile=False, is_hazmat=False):
        """
        Рассчитать цену для перевозчика
        
        Parameters:
        -----------
        distance_miles : float
            Расстояние маршрута в милях
        vehicle_type : str
            Тип транспорта: CARGO_VAN, BOX_TRUCK, SMALL_STRAIGHT, LARGE_STRAIGHT, TRACTOR_TRAILER
        weight_lbs : int
            Вес груза в фунтах
        requires_refrigeration : bool
            Требуется холодильник
        is_urgent : bool
            Срочная доставка
        is_fragile : bool
            Хрупкий груз
        is_hazmat : bool
            Опасный груз (hazmat)
        
        Returns:
        --------
        dict : {
            'price': float,              # Итоговая цена
            'base_price': float,         # Базовая цена
            'distance_miles': float,     # Расстояние
            'price_per_mile': float,     # Цена за милю
            'vehicle_type': str,         # Тип транспорта
            'breakdown': dict            # Детализация расчёта
        }
        """
        
        # Защита от нулевого расстояния
        if distance_miles <= 0:
            distance_miles = 50  # Минимум 50 миль
        
        # Получить базовую ставку за милю
        rate_per_mile = self.base_rates.get(vehicle_type, 1.20)
        
        # Корректировка ставки по весу груза
        weight_multiplier = self._get_weight_multiplier(weight_lbs)
        adjusted_rate = rate_per_mile * weight_multiplier
        
        # Корректировка для дальних маршрутов (скидка)
        if distance_miles > 1000:
            adjusted_rate *= 0.92  # -8% для дальних маршрутов
        elif distance_miles > 500:
            adjusted_rate *= 0.96  # -4% для средних маршрутов
        
        # Базовая цена
        base_price = distance_miles * adjusted_rate
        
        # Применить минимальную гарантированную оплату
        min_payment = self.minimum_payment.get(vehicle_type, 500)
        if base_price < min_payment:
            base_price = min_payment
        
        # Применить факторы специальных услуг
        final_price = base_price
        breakdown = {'base_price': round(base_price, 2)}
        
        if requires_refrigeration:
            final_price *= 1.35  # +35%
            breakdown['refrigeration'] = '+35%'
        
        if is_urgent:
            final_price *= 1.45  # +45%
            breakdown['urgent'] = '+45%'
        
        if is_fragile:
            final_price *= 1.18  # +18%
            breakdown['fragile'] = '+18%'
        
        if is_hazmat:
            final_price *= 1.28  # +28%
            breakdown['hazmat'] = '+28%'
        
        return {
            'price': round(final_price, 2),
            'base_price': round(base_price, 2),
            'distance_miles': distance_miles,
            'price_per_mile': round(final_price / distance_miles, 2),
            'vehicle_type': vehicle_type,
            'minimum_payment': min_payment,
            'breakdown': breakdown
        }
    
    def _get_weight_multiplier(self, weight_lbs):
        """Получить множитель по весу груза"""
        if weight_lbs <= 2000:       # Pickup Truck
            return 1.0
        elif weight_lbs <= 4000:     # Cargo Van
            return 1.08
        elif weight_lbs <= 8000:     # Box Truck
            return 1.20
        elif weight_lbs <= 15000:    # Small Straight
            return 1.35
        elif weight_lbs <= 25000:    # Large Straight
            return 1.55
        else:                        # Tractor Trailer
            return 1.80


# Пример использования
if __name__ == "__main__":
    engine = CarrierPricingEngine()
    
    # Пример 1: Простой маршрут на фургоне
    result = engine.calculate_price(
        distance_miles=250,
        vehicle_type='CARGO_VAN',
        weight_lbs=3000
    )
    print(f"Цена: ${result['price']}")
    print(f"За милю: ${result['price_per_mile']}")
    print(f"Детализация: {result['breakdown']}")
    print()
    
    # Пример 2: Срочная доставка с холодильником
    result = engine.calculate_price(
        distance_miles=500,
        vehicle_type='SMALL_STRAIGHT',
        weight_lbs=8000,
        requires_refrigeration=True,
        is_urgent=True
    )
    print(f"Цена со спец. услугами: ${result['price']}")
    print(f"Базовая цена: ${result['base_price']}")
    print(f"Детализация: {result['breakdown']}")
```

---

## 📊 REST API Endpoints

### POST `/api/calculate_price`

Рассчитать цену для маршрута

**Request Body:**
```json
{
  "distance_miles": 350.5,
  "vehicle_type": "CARGO_VAN",
  "weight_lbs": 4500,
  "requires_refrigeration": false,
  "is_urgent": false,
  "is_fragile": true,
  "is_hazmat": false
}
```

**Response:**
```json
{
  "success": true,
  "price": 465.75,
  "base_price": 394.70,
  "distance_miles": 350.5,
  "price_per_mile": 1.33,
  "vehicle_type": "CARGO_VAN",
  "minimum_payment": 500,
  "breakdown": {
    "base_price": 394.70,
    "fragile": "+18%"
  }
}
```

### Создайте Flask API (`app.py`):

```python
from flask import Flask, request, jsonify
from carrier_pricing import CarrierPricingEngine

app = Flask(__name__)
pricing_engine = CarrierPricingEngine()

@app.route('/api/calculate_price', methods=['POST'])
def calculate_price():
    """API endpoint для расчёта цены"""
    try:
        data = request.get_json()
        
        # Получить параметры
        distance_miles = float(data.get('distance_miles', 0))
        vehicle_type = data.get('vehicle_type', 'CARGO_VAN')
        weight_lbs = int(data.get('weight_lbs', 3500))
        requires_refrigeration = data.get('requires_refrigeration', False)
        is_urgent = data.get('is_urgent', False)
        is_fragile = data.get('is_fragile', False)
        is_hazmat = data.get('is_hazmat', False)
        
        # Рассчитать цену
        result = pricing_engine.calculate_price(
            distance_miles=distance_miles,
            vehicle_type=vehicle_type,
            weight_lbs=weight_lbs,
            requires_refrigeration=requires_refrigeration,
            is_urgent=is_urgent,
            is_fragile=is_fragile,
            is_hazmat=is_hazmat
        )
        
        return jsonify({
            'success': True,
            **result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Carrier Pricing Engine',
        'version': '1.0.0'
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
```

---

## 📐 Формулы расчёта

### 1. Базовая цена:
```
base_price = distance_miles × rate_per_mile × weight_multiplier × distance_multiplier
```

### 2. Weight Multipliers (множители по весу):
- ≤ 2,000 lbs: 1.0 (без изменений)
- ≤ 4,000 lbs: 1.08 (+8%)
- ≤ 8,000 lbs: 1.20 (+20%)
- ≤ 15,000 lbs: 1.35 (+35%)
- ≤ 25,000 lbs: 1.55 (+55%)
- > 25,000 lbs: 1.80 (+80%)

### 3. Distance Multipliers (скидки за дальность):
- > 1,000 миль: 0.92 (-8%)
- > 500 миль: 0.96 (-4%)
- < 500 миль: 1.0 (без скидки)

### 4. Service Multipliers (надбавки за услуги):
- Холодильник (refrigeration): × 1.35 (+35%)
- Срочность (urgent): × 1.45 (+45%)
- Хрупкий груз (fragile): × 1.18 (+18%)
- Опасный груз (hazmat): × 1.28 (+28%)

### 5. Минимальная гарантированная оплата:
```
if base_price < minimum_payment:
    base_price = minimum_payment
```

---

## 🚛 Типы транспорта и базовые ставки

| Тип транспорта | Код | Ставка/миля | Минимум | Грузоподъёмность |
|---------------|-----|------------|---------|------------------|
| Фургон | `CARGO_VAN` | $1.20 | $500 | до 4,500 lbs |
| Коробка | `BOX_TRUCK` | $1.20 | $700 | до 8,000 lbs |
| Малый прямой | `SMALL_STRAIGHT` | $1.40 | $700 | до 15,000 lbs |
| Большой прямой | `LARGE_STRAIGHT` | $1.70 | $900 | до 25,000 lbs |
| Полуприцеп | `TRACTOR_TRAILER` | $2.10 | $950 | до 80,000 lbs |

---

## 🧮 Примеры расчётов

### Пример 1: Простой маршрут
```
Расстояние: 300 миль
Транспорт: CARGO_VAN
Вес: 3,000 lbs

Расчёт:
- Базовая ставка: $1.20/миля
- Weight multiplier: 1.08 (3,000 lbs)
- Adjusted rate: $1.20 × 1.08 = $1.296/миля
- Base price: 300 × $1.296 = $388.80
- Минимум: $500
- ИТОГО: $500 (применён минимум)
```

### Пример 2: Дальний маршрут с холодильником
```
Расстояние: 1,200 миль
Транспорт: SMALL_STRAIGHT
Вес: 10,000 lbs
Холодильник: Да

Расчёт:
- Базовая ставка: $1.40/миля
- Weight multiplier: 1.35 (10,000 lbs)
- Distance multiplier: 0.92 (>1000 миль)
- Adjusted rate: $1.40 × 1.35 × 0.92 = $1.739/миля
- Base price: 1,200 × $1.739 = $2,086.80
- Refrigeration: $2,086.80 × 1.35 = $2,817.18
- ИТОГО: $2,817.18
```

### Пример 3: Срочная хрупкая доставка
```
Расстояние: 450 миль
Транспорт: BOX_TRUCK
Вес: 5,500 lbs
Срочность: Да
Хрупкость: Да

Расчёт:
- Базовая ставка: $1.20/миля
- Weight multiplier: 1.20 (5,500 lbs)
- Adjusted rate: $1.20 × 1.20 = $1.44/миля
- Base price: 450 × $1.44 = $648.00
- Urgent: $648.00 × 1.45 = $939.60
- Fragile: $939.60 × 1.18 = $1,108.73
- ИТОГО: $1,108.73
```

---

## 🔧 Установка зависимостей

### Для Replit:

1. Создайте файл `requirements.txt`:
```
Flask==3.0.0
```

2. Replit автоматически установит зависимости

### Локально:
```bash
pip install Flask
```

---

## 🌐 Тестирование API

### Используя curl:

```bash
# Простой расчёт
curl -X POST https://ваш-домен.replit.app/api/calculate_price \
  -H "Content-Type: application/json" \
  -d '{
    "distance_miles": 500,
    "vehicle_type": "CARGO_VAN",
    "weight_lbs": 4000
  }'

# Со спец. услугами
curl -X POST https://ваш-домен.replit.app/api/calculate_price \
  -H "Content-Type: application/json" \
  -d '{
    "distance_miles": 750,
    "vehicle_type": "SMALL_STRAIGHT",
    "weight_lbs": 12000,
    "requires_refrigeration": true,
    "is_urgent": true
  }'
```

### Используя Python requests:

```python
import requests

url = "https://ваш-домен.replit.app/api/calculate_price"

payload = {
    "distance_miles": 600,
    "vehicle_type": "LARGE_STRAIGHT",
    "weight_lbs": 18000,
    "is_fragile": True
}

response = requests.post(url, json=payload)
result = response.json()

print(f"Цена: ${result['price']}")
print(f"Детализация: {result['breakdown']}")
```

---

## ⚡ Быстрая интеграция в существующий проект

### Вариант 1: Копировать класс напрямую

Скопируйте класс `CarrierPricingEngine` в ваш проект и используйте:

```python
from carrier_pricing import CarrierPricingEngine

pricing = CarrierPricingEngine()
result = pricing.calculate_price(
    distance_miles=400,
    vehicle_type='CARGO_VAN'
)
print(result['price'])
```

### Вариант 2: HTTP API

Разверните на отдельном Replit и делайте HTTP запросы:

```python
import requests

def get_carrier_price(distance, vehicle_type, **kwargs):
    response = requests.post(
        "https://pricing-engine.your-domain.replit.app/api/calculate_price",
        json={
            "distance_miles": distance,
            "vehicle_type": vehicle_type,
            **kwargs
        }
    )
    return response.json()

# Использование
price_data = get_carrier_price(500, 'CARGO_VAN', is_urgent=True)
print(f"Цена: ${price_data['price']}")
```

---

## 📝 Важные заметки

### ✅ Что ВКЛЮЧЕНО:
- Базовые ставки перевозчиков ($1.20 - $2.10/миля)
- Корректировка по весу груза
- Скидки за дальние маршруты
- Минимальная гарантированная оплата
- Надбавки за спец. услуги (холодильник, срочность, хрупкость, hazmat)

### ❌ Что НЕ ВКЛЮЧЕНО:
- ⛔ **Маржа брокера** (обычно 15%)
- ⛔ Налоги и сборы
- ⛔ Страхование груза
- ⛔ Топливные надбавки (fuel surcharge)

### 💡 Это значит:
Цена, которую возвращает движок - это **прямая цена для перевозчика**.
Если вы брокер, добавьте свою маржу:

```python
carrier_price = 1000.00
broker_margin = 0.15  # 15%
client_price = carrier_price * (1 + broker_margin)
# client_price = $1,150.00
```

---

## 🚀 Деплой на Replit

1. Создайте новый Python Replit
2. Скопируйте код из этой документации
3. Нажмите **Run**
4. Ваш API доступен по адресу: `https://your-repl.replit.app`

---

## 📞 Поддержка

Вопросы? Создайте issue или напишите документацию в вашем проекте.

---

**Версия:** 1.0.0  
**Дата:** Октябрь 2025  
**Лицензия:** MIT
