"""
Carrier Pricing API - Simple Flask API for carrier pricing
Developed for separate Replit deployment without broker margin

Just copy this file to a new Python Replit and run it!
"""

from flask import Flask, request, jsonify
import math

class CarrierPricingEngine:
    """Simple pricing engine for carriers (no broker margin)"""
    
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
        """Рассчитать цену для перевозчика (без маржи брокера)"""
        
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


# Flask App
app = Flask(__name__)
pricing_engine = CarrierPricingEngine()


@app.route('/')
def home():
    """Home page with API documentation"""
    return """
    <html>
        <head>
            <title>Carrier Pricing API</title>
            <style>
                body { 
                    font-family: 'Segoe UI', sans-serif; 
                    max-width: 1000px; 
                    margin: 50px auto; 
                    padding: 20px;
                    background: #f5f5f5;
                }
                .container {
                    background: white;
                    padding: 40px;
                    border-radius: 10px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                h1 { color: #2c3e50; }
                h2 { color: #34495e; margin-top: 30px; }
                code { 
                    background: #f8f9fa; 
                    padding: 2px 6px; 
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                }
                pre { 
                    background: #2c3e50; 
                    color: #ecf0f1; 
                    padding: 20px; 
                    border-radius: 5px; 
                    overflow-x: auto;
                }
                .endpoint { 
                    background: #3498db; 
                    color: white; 
                    padding: 8px 15px; 
                    border-radius: 5px; 
                    display: inline-block;
                    margin: 10px 0;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 20px 0;
                }
                th, td {
                    padding: 12px;
                    text-align: left;
                    border-bottom: 1px solid #ddd;
                }
                th {
                    background-color: #3498db;
                    color: white;
                }
                tr:hover {
                    background-color: #f5f5f5;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>🚛 Carrier Pricing API</h1>
                <p>Simple pricing engine for carriers (no broker margin)</p>
                
                <h2>📍 API Endpoints</h2>
                
                <div class="endpoint">POST /api/calculate_price</div>
                <p>Calculate carrier price for a shipment</p>
                
                <h3>Request Example:</h3>
                <pre>{
  "distance_miles": 500,
  "vehicle_type": "CARGO_VAN",
  "weight_lbs": 4000,
  "requires_refrigeration": false,
  "is_urgent": false,
  "is_fragile": true,
  "is_hazmat": false
}</pre>
                
                <h3>Response Example:</h3>
                <pre>{
  "success": true,
  "price": 708.48,
  "base_price": 600.00,
  "distance_miles": 500,
  "price_per_mile": 1.42,
  "vehicle_type": "CARGO_VAN",
  "minimum_payment": 500,
  "breakdown": {
    "base_price": 600.00,
    "fragile": "+18%"
  }
}</pre>
                
                <h2>🚛 Vehicle Types & Base Rates</h2>
                <table>
                    <tr>
                        <th>Vehicle Type</th>
                        <th>Code</th>
                        <th>Rate/Mile</th>
                        <th>Minimum Payment</th>
                    </tr>
                    <tr>
                        <td>Cargo Van</td>
                        <td><code>CARGO_VAN</code></td>
                        <td>$1.20</td>
                        <td>$500</td>
                    </tr>
                    <tr>
                        <td>Box Truck</td>
                        <td><code>BOX_TRUCK</code></td>
                        <td>$1.20</td>
                        <td>$700</td>
                    </tr>
                    <tr>
                        <td>Small Straight</td>
                        <td><code>SMALL_STRAIGHT</code></td>
                        <td>$1.40</td>
                        <td>$700</td>
                    </tr>
                    <tr>
                        <td>Large Straight</td>
                        <td><code>LARGE_STRAIGHT</code></td>
                        <td>$1.70</td>
                        <td>$900</td>
                    </tr>
                    <tr>
                        <td>Tractor Trailer</td>
                        <td><code>TRACTOR_TRAILER</code></td>
                        <td>$2.10</td>
                        <td>$950</td>
                    </tr>
                </table>
                
                <h2>⚙️ Service Multipliers</h2>
                <table>
                    <tr>
                        <th>Service</th>
                        <th>Parameter</th>
                        <th>Multiplier</th>
                    </tr>
                    <tr>
                        <td>Refrigeration</td>
                        <td><code>requires_refrigeration</code></td>
                        <td>+35%</td>
                    </tr>
                    <tr>
                        <td>Urgent Delivery</td>
                        <td><code>is_urgent</code></td>
                        <td>+45%</td>
                    </tr>
                    <tr>
                        <td>Fragile Cargo</td>
                        <td><code>is_fragile</code></td>
                        <td>+18%</td>
                    </tr>
                    <tr>
                        <td>Hazmat</td>
                        <td><code>is_hazmat</code></td>
                        <td>+28%</td>
                    </tr>
                </table>
                
                <h2>🧮 Test the API</h2>
                <p>Use curl to test:</p>
                <pre>curl -X POST https://your-repl.replit.app/api/calculate_price \\
  -H "Content-Type: application/json" \\
  -d '{
    "distance_miles": 500,
    "vehicle_type": "CARGO_VAN",
    "weight_lbs": 4000
  }'</pre>
                
                <p style="margin-top: 40px; color: #7f8c8d; font-size: 14px;">
                    ⚠️ Note: Prices do NOT include broker margin, taxes, or fuel surcharge
                </p>
            </div>
        </body>
    </html>
    """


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


@app.route('/api/rates', methods=['GET'])
def get_rates():
    """Get all base rates and minimums"""
    return jsonify({
        'base_rates': pricing_engine.base_rates,
        'minimum_payments': pricing_engine.minimum_payment,
        'service_multipliers': {
            'refrigeration': 1.35,
            'urgent': 1.45,
            'fragile': 1.18,
            'hazmat': 1.28
        },
        'distance_discounts': {
            '>1000_miles': 0.92,
            '>500_miles': 0.96,
            '<500_miles': 1.0
        }
    })


if __name__ == '__main__':
    print("🚛 Carrier Pricing API Starting...")
    print("📊 Base rates loaded:")
    for vehicle, rate in pricing_engine.base_rates.items():
        print(f"   {vehicle}: ${rate}/mile (min: ${pricing_engine.minimum_payment[vehicle]})")
    print("\n✅ API Ready! Visit http://0.0.0.0:5000 for documentation\n")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
