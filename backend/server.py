from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import hashlib
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = 'HS256'

app = FastAPI(title="DriveX API")
api = APIRouter(prefix="/api")

# ── Auth Utilities ──────────────────────────────────────────────
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=72),
        'iat': datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request):
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_role(*roles):
    async def check(user=Depends(get_current_user)):
        if user['role'] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return check

# ── Pydantic Models ─────────────────────────────────────────────
class RegisterInput(BaseModel):
    name: str
    email: str
    phone: str
    password: str
    role: str = "user"
    user_type: str = "normal"

class LoginInput(BaseModel):
    email: str
    password: str

class VehicleCreate(BaseModel):
    title: str
    description: str
    type: str
    brand: str
    model: str
    year: int
    fuel_type: str
    transmission: str
    seats: int
    price_per_day: float
    deposit_amount: float = 0
    deposit_required: bool = True
    booking_amount: float = 0
    location: str
    city: str
    images: List[str] = []
    features: List[str] = []

class BookingCreate(BaseModel):
    vehicle_id: str
    start_date: str
    end_date: str
    booking_type: str = "self_drive"

class KYCSubmit(BaseModel):
    document_type: str
    document_number: str

class PaymentInitiate(BaseModel):
    booking_id: str
    amount: float
    type: str = "booking"

# ── Auth Routes ─────────────────────────────────────────────────
@api.post("/auth/register")
async def register(data: RegisterInput):
    existing = await db.users.find_one({'email': data.email})
    if existing:
        raise HTTPException(400, "Email already registered")
    user_id = str(uuid.uuid4())
    user = {
        'id': user_id, 'name': data.name, 'email': data.email,
        'phone': data.phone, 'password_hash': hash_password(data.password),
        'role': data.role, 'user_type': data.user_type,
        'kyc_status': 'pending', 'avatar': None, 'is_verified': False,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    await db.wallets.insert_one({
        'id': str(uuid.uuid4()), 'user_id': user_id,
        'balance': 0.0, 'created_at': datetime.now(timezone.utc).isoformat()
    })
    token = create_token(user_id, data.role)
    return {
        'token': token,
        'user': {
            'id': user_id, 'name': data.name, 'email': data.email,
            'phone': data.phone, 'role': data.role,
            'user_type': data.user_type, 'kyc_status': 'pending'
        }
    }

@api.post("/auth/login")
async def login(data: LoginInput):
    user = await db.users.find_one({'email': data.email}, {'_id': 0})
    if not user or not verify_password(data.password, user['password_hash']):
        raise HTTPException(400, "Invalid credentials")
    token = create_token(user['id'], user['role'])
    safe_user = {k: v for k, v in user.items() if k != 'password_hash'}
    return {'token': token, 'user': safe_user}

@api.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    return {k: v for k, v in user.items() if k != 'password_hash'}

@api.post("/auth/send-otp")
async def send_otp(data: dict):
    return {"message": "OTP sent successfully", "otp": "123456"}

@api.post("/auth/verify-otp")
async def verify_otp(data: dict):
    if data.get('otp') == '123456':
        if 'user_id' in data:
            await db.users.update_one({'id': data['user_id']}, {'$set': {'is_verified': True}})
        return {"message": "OTP verified", "verified": True}
    raise HTTPException(400, "Invalid OTP")

# ── Vehicle Routes ──────────────────────────────────────────────
@api.get("/vehicles")
async def list_vehicles(
    type: Optional[str] = None, city: Optional[str] = None,
    min_price: Optional[float] = None, max_price: Optional[float] = None,
    brand: Optional[str] = None, fuel_type: Optional[str] = None,
    transmission: Optional[str] = None, seats: Optional[int] = None,
    search: Optional[str] = None, page: int = 1, limit: int = 12
):
    query = {'approval_status': 'approved', 'is_available': True}
    if type:
        query['type'] = type
    if city:
        query['city'] = {'$regex': city, '$options': 'i'}
    price_filter = {}
    if min_price:
        price_filter['$gte'] = min_price
    if max_price:
        price_filter['$lte'] = max_price
    if price_filter:
        query['price_per_day'] = price_filter
    if brand:
        query['brand'] = {'$regex': brand, '$options': 'i'}
    if fuel_type:
        query['fuel_type'] = fuel_type
    if transmission:
        query['transmission'] = transmission
    if seats:
        query['seats'] = seats
    if search:
        query['$or'] = [
            {'title': {'$regex': search, '$options': 'i'}},
            {'brand': {'$regex': search, '$options': 'i'}},
            {'model': {'$regex': search, '$options': 'i'}},
            {'city': {'$regex': search, '$options': 'i'}}
        ]
    skip = (page - 1) * limit
    total = await db.vehicles.count_documents(query)
    vehicles = await db.vehicles.find(query, {'_id': 0}).skip(skip).limit(limit).to_list(limit)
    return {'vehicles': vehicles, 'total': total, 'page': page, 'pages': max((total + limit - 1) // limit, 1)}

@api.get("/vehicles/{vehicle_id}")
async def get_vehicle(vehicle_id: str):
    vehicle = await db.vehicles.find_one({'id': vehicle_id}, {'_id': 0})
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")
    owner = await db.users.find_one({'id': vehicle['owner_id']}, {'_id': 0, 'password_hash': 0})
    vehicle['owner'] = owner
    bookings = await db.bookings.find(
        {'vehicle_id': vehicle_id, 'status': {'$in': ['confirmed', 'active']}},
        {'_id': 0, 'start_date': 1, 'end_date': 1}
    ).to_list(100)
    vehicle['booked_dates'] = bookings
    return vehicle

@api.post("/vehicles")
async def create_vehicle(data: VehicleCreate, user=Depends(require_role('owner', 'admin'))):
    vehicle_id = str(uuid.uuid4())
    vehicle = {
        'id': vehicle_id, 'owner_id': user['id'],
        **data.model_dump(),
        'is_available': True, 'approval_status': 'pending',
        'rating': 0, 'total_trips': 0,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    await db.vehicles.insert_one(vehicle)
    vehicle.pop('_id', None)
    return vehicle

@api.put("/vehicles/{vehicle_id}")
async def update_vehicle(vehicle_id: str, data: dict, user=Depends(require_role('owner', 'admin'))):
    vehicle = await db.vehicles.find_one({'id': vehicle_id})
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")
    if vehicle['owner_id'] != user['id'] and user['role'] != 'admin':
        raise HTTPException(403, "Not authorized")
    data['updated_at'] = datetime.now(timezone.utc).isoformat()
    for key in ['id', 'owner_id', '_id']:
        data.pop(key, None)
    await db.vehicles.update_one({'id': vehicle_id}, {'$set': data})
    updated = await db.vehicles.find_one({'id': vehicle_id}, {'_id': 0})
    return updated

@api.delete("/vehicles/{vehicle_id}")
async def delete_vehicle(vehicle_id: str, user=Depends(require_role('owner', 'admin'))):
    vehicle = await db.vehicles.find_one({'id': vehicle_id})
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")
    if vehicle['owner_id'] != user['id'] and user['role'] != 'admin':
        raise HTTPException(403, "Not authorized")
    await db.vehicles.delete_one({'id': vehicle_id})
    return {"message": "Vehicle deleted"}

# ── Booking Routes ──────────────────────────────────────────────
@api.post("/bookings")
async def create_booking(data: BookingCreate, user=Depends(get_current_user)):
    vehicle = await db.vehicles.find_one({'id': data.vehicle_id}, {'_id': 0})
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")
    if not vehicle['is_available']:
        raise HTTPException(400, "Vehicle not available")
    start = datetime.fromisoformat(data.start_date)
    end = datetime.fromisoformat(data.end_date)
    days = max((end - start).days, 1)
    total = days * vehicle['price_per_day']
    commission = total * 0.08
    deposit_required = vehicle.get('deposit_required', True)
    deposit = vehicle.get('deposit_amount', 0) if deposit_required else 0
    booking_amt = vehicle.get('booking_amount', 0)
    booking_id = str(uuid.uuid4())
    booking = {
        'id': booking_id, 'vehicle_id': data.vehicle_id,
        'user_id': user['id'], 'owner_id': vehicle['owner_id'],
        'vehicle_title': vehicle['title'],
        'vehicle_image': vehicle['images'][0] if vehicle.get('images') else None,
        'start_date': data.start_date, 'end_date': data.end_date,
        'booking_type': data.booking_type, 'days': days,
        'price_per_day': vehicle['price_per_day'],
        'total_amount': total,
        'deposit_required': deposit_required,
        'deposit_amount': deposit,
        'booking_amount': booking_amt,
        'commission': commission, 'owner_payout': total - commission,
        'status': 'pending', 'payment_status': 'pending',
        'cancellation_reason': None,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    await db.bookings.insert_one(booking)
    booking.pop('_id', None)
    return booking

@api.get("/bookings")
async def list_bookings(user=Depends(get_current_user), status: Optional[str] = None):
    query = {'user_id': user['id']}
    if status:
        query['status'] = status
    bookings = await db.bookings.find(query, {'_id': 0}).sort('created_at', -1).to_list(100)
    return bookings

@api.get("/bookings/{booking_id}")
async def get_booking(booking_id: str, user=Depends(get_current_user)):
    booking = await db.bookings.find_one({'id': booking_id}, {'_id': 0})
    if not booking:
        raise HTTPException(404, "Booking not found")
    if booking['user_id'] != user['id'] and booking['owner_id'] != user['id'] and user['role'] not in ['admin', 'super_admin']:
        raise HTTPException(403, "Not authorized")
    return booking

@api.put("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, data: dict = None, user=Depends(get_current_user)):
    if data is None:
        data = {}
    booking = await db.bookings.find_one({'id': booking_id}, {'_id': 0})
    if not booking:
        raise HTTPException(404, "Booking not found")
    if booking['user_id'] != user['id'] and user['role'] not in ['admin', 'super_admin']:
        raise HTTPException(403, "Not authorized")
    if booking['status'] in ['completed', 'cancelled']:
        raise HTTPException(400, "Cannot cancel this booking")
    now = datetime.now(timezone.utc)
    start = datetime.fromisoformat(booking['start_date']).replace(tzinfo=timezone.utc) if '+' not in booking['start_date'] else datetime.fromisoformat(booking['start_date'])
    hours_until_start = (start - now).total_seconds() / 3600
    refund_amount = 0
    if hours_until_start > 48:
        refund_amount = booking['total_amount']
    elif hours_until_start > 24:
        refund_amount = booking['total_amount'] * 0.5
    await db.bookings.update_one(
        {'id': booking_id},
        {'$set': {
            'status': 'cancelled',
            'cancellation_reason': data.get('reason', 'User cancelled'),
            'refund_amount': refund_amount,
            'updated_at': datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"message": "Booking cancelled", "refund_amount": refund_amount}

@api.put("/bookings/{booking_id}/status")
async def update_booking_status(booking_id: str, data: dict, user=Depends(get_current_user)):
    booking = await db.bookings.find_one({'id': booking_id})
    if not booking:
        raise HTTPException(404, "Booking not found")
    if booking['owner_id'] != user['id'] and user['role'] not in ['admin', 'super_admin']:
        raise HTTPException(403, "Not authorized")
    new_status = data.get('status')
    if new_status not in ['confirmed', 'active', 'completed', 'cancelled']:
        raise HTTPException(400, "Invalid status")
    update = {'status': new_status, 'updated_at': datetime.now(timezone.utc).isoformat()}
    if new_status == 'confirmed':
        update['payment_status'] = 'paid'
    await db.bookings.update_one({'id': booking_id}, {'$set': update})
    return {"message": f"Booking {new_status}"}

# ── Owner Routes ────────────────────────────────────────────────
@api.get("/owner/vehicles")
async def owner_vehicles(user=Depends(require_role('owner', 'admin'))):
    vehicles = await db.vehicles.find({'owner_id': user['id']}, {'_id': 0}).to_list(100)
    return vehicles

@api.get("/owner/bookings")
async def owner_bookings(user=Depends(require_role('owner', 'admin')), status: Optional[str] = None):
    query = {'owner_id': user['id']}
    if status:
        query['status'] = status
    bookings = await db.bookings.find(query, {'_id': 0}).sort('created_at', -1).to_list(100)
    return bookings

@api.get("/owner/earnings")
async def owner_earnings(user=Depends(require_role('owner', 'admin'))):
    completed = await db.bookings.find(
        {'owner_id': user['id'], 'status': 'completed'}, {'_id': 0}
    ).to_list(1000)
    total_earnings = sum(b.get('owner_payout', 0) for b in completed)
    pending = await db.bookings.count_documents({'owner_id': user['id'], 'status': 'pending'})
    active = await db.bookings.count_documents({'owner_id': user['id'], 'status': {'$in': ['confirmed', 'active']}})
    total_vehicles = await db.vehicles.count_documents({'owner_id': user['id']})
    return {
        'total_earnings': total_earnings, 'total_trips': len(completed),
        'pending_bookings': pending, 'active_bookings': active,
        'total_vehicles': total_vehicles, 'recent_bookings': completed[:10]
    }

# ── Admin Routes ────────────────────────────────────────────────
@api.get("/admin/stats")
async def admin_stats(user=Depends(require_role('admin', 'super_admin'))):
    total_users = await db.users.count_documents({'role': 'user'})
    total_owners = await db.users.count_documents({'role': 'owner'})
    total_vehicles = await db.vehicles.count_documents({})
    total_bookings = await db.bookings.count_documents({})
    pending_kyc = await db.kyc_documents.count_documents({'status': 'pending'})
    pending_vehicles = await db.vehicles.count_documents({'approval_status': 'pending'})
    completed = await db.bookings.find(
        {'status': 'completed'}, {'_id': 0, 'commission': 1}
    ).to_list(10000)
    total_revenue = sum(b.get('commission', 0) for b in completed)
    return {
        'total_users': total_users, 'total_owners': total_owners,
        'total_vehicles': total_vehicles, 'total_bookings': total_bookings,
        'pending_kyc': pending_kyc, 'pending_vehicles': pending_vehicles,
        'total_revenue': total_revenue
    }

@api.get("/admin/users")
async def admin_users(user=Depends(require_role('admin', 'super_admin')), role: Optional[str] = None):
    query = {}
    if role:
        query['role'] = role
    users = await db.users.find(query, {'_id': 0, 'password_hash': 0}).to_list(1000)
    return users

@api.get("/admin/kyc-reviews")
async def admin_kyc_reviews(user=Depends(require_role('admin', 'super_admin')), status: Optional[str] = None):
    query = {}
    if status:
        query['status'] = status
    kyc_docs = await db.kyc_documents.find(query, {'_id': 0}).to_list(1000)
    for doc in kyc_docs:
        u = await db.users.find_one({'id': doc['user_id']}, {'_id': 0, 'password_hash': 0})
        doc['user'] = u
    return kyc_docs

@api.put("/admin/kyc/{kyc_id}/review")
async def admin_review_kyc(kyc_id: str, data: dict, user=Depends(require_role('admin', 'super_admin'))):
    status = data.get('status')
    notes = data.get('notes', '')
    kyc_doc = await db.kyc_documents.find_one({'id': kyc_id})
    if not kyc_doc:
        raise HTTPException(404, "KYC document not found")
    await db.kyc_documents.update_one(
        {'id': kyc_id},
        {'$set': {'status': status, 'admin_notes': notes, 'reviewed_by': user['id'],
                  'reviewed_at': datetime.now(timezone.utc).isoformat()}}
    )
    if status == 'approved':
        pending = await db.kyc_documents.count_documents(
            {'user_id': kyc_doc['user_id'], 'status': {'$ne': 'approved'}, 'id': {'$ne': kyc_id}}
        )
        if pending == 0:
            await db.users.update_one({'id': kyc_doc['user_id']}, {'$set': {'kyc_status': 'approved'}})
    elif status == 'rejected':
        await db.users.update_one({'id': kyc_doc['user_id']}, {'$set': {'kyc_status': 'rejected'}})
    return {"message": f"KYC {status}"}

@api.get("/admin/vehicles")
async def admin_vehicles(user=Depends(require_role('admin', 'super_admin')), status: Optional[str] = None):
    query = {}
    if status:
        query['approval_status'] = status
    vehicles = await db.vehicles.find(query, {'_id': 0}).to_list(1000)
    return vehicles

@api.put("/admin/vehicles/{vehicle_id}/approve")
async def admin_approve_vehicle(vehicle_id: str, data: dict, user=Depends(require_role('admin', 'super_admin'))):
    status = data.get('status', 'approved')
    await db.vehicles.update_one(
        {'id': vehicle_id},
        {'$set': {'approval_status': status, 'updated_at': datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": f"Vehicle {status}"}

@api.get("/admin/bookings")
async def admin_bookings(user=Depends(require_role('admin', 'super_admin')), status: Optional[str] = None):
    query = {}
    if status:
        query['status'] = status
    bookings = await db.bookings.find(query, {'_id': 0}).sort('created_at', -1).to_list(1000)
    return bookings

# ── KYC Routes ──────────────────────────────────────────────────
@api.post("/kyc/submit")
async def submit_kyc(data: KYCSubmit, user=Depends(get_current_user)):
    kyc_id = str(uuid.uuid4())
    doc = {
        'id': kyc_id, 'user_id': user['id'],
        'document_type': data.document_type,
        'document_hash': hashlib.sha256(data.document_number.encode()).hexdigest(),
        'status': 'pending', 'admin_notes': '', 'reviewed_by': None,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    await db.kyc_documents.insert_one(doc)
    doc.pop('_id', None)
    await db.users.update_one({'id': user['id']}, {'$set': {'kyc_status': 'under_review'}})
    return doc

@api.get("/kyc/status")
async def kyc_status(user=Depends(get_current_user)):
    docs = await db.kyc_documents.find({'user_id': user['id']}, {'_id': 0}).to_list(20)
    return {'kyc_status': user.get('kyc_status', 'pending'), 'documents': docs}

# ── Payment Routes (Mock) ──────────────────────────────────────
@api.post("/payments/initiate")
async def initiate_payment(data: PaymentInitiate, user=Depends(get_current_user)):
    payment_id = str(uuid.uuid4())
    payment = {
        'id': payment_id, 'booking_id': data.booking_id,
        'user_id': user['id'], 'amount': data.amount,
        'type': data.type, 'status': 'completed',
        'transaction_id': f"TXN_{uuid.uuid4().hex[:12].upper()}",
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment)
    payment.pop('_id', None)
    await db.bookings.update_one(
        {'id': data.booking_id},
        {'$set': {'payment_status': 'paid', 'status': 'confirmed'}}
    )
    return payment

@api.get("/payments/history")
async def payment_history(user=Depends(get_current_user)):
    payments = await db.payments.find({'user_id': user['id']}, {'_id': 0}).sort('created_at', -1).to_list(100)
    return payments

@api.get("/wallet")
async def get_wallet(user=Depends(get_current_user)):
    wallet = await db.wallets.find_one({'user_id': user['id']}, {'_id': 0})
    if not wallet:
        wallet = {'balance': 0.0}
    return wallet

# ── Profile Routes ──────────────────────────────────────────────
@api.put("/users/profile")
async def update_profile(data: dict, user=Depends(get_current_user)):
    allowed = {'name', 'phone', 'avatar'}
    update = {k: v for k, v in data.items() if k in allowed}
    update['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.users.update_one({'id': user['id']}, {'$set': update})
    updated = await db.users.find_one({'id': user['id']}, {'_id': 0, 'password_hash': 0})
    return updated

# ── Seed Data ───────────────────────────────────────────────────
@api.post("/seed")
async def seed_data():
    user_count = await db.users.count_documents({})
    if user_count > 0:
        return {"message": "Data already seeded", "users": user_count}

    admin_id = str(uuid.uuid4())
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    owner1_id = str(uuid.uuid4())
    owner2_id = str(uuid.uuid4())

    users = [
        {'id': admin_id, 'name': 'DriveX Admin', 'email': 'admin@drivex.com', 'phone': '9999900000',
         'password_hash': hash_password('admin123'), 'role': 'admin', 'user_type': 'normal',
         'kyc_status': 'approved', 'avatar': None, 'is_verified': True,
         'created_at': datetime.now(timezone.utc).isoformat(), 'updated_at': datetime.now(timezone.utc).isoformat()},
        {'id': user1_id, 'name': 'Rahul Sharma', 'email': 'rahul@test.com', 'phone': '9876543210',
         'password_hash': hash_password('test123'), 'role': 'user', 'user_type': 'normal',
         'kyc_status': 'approved', 'avatar': None, 'is_verified': True,
         'created_at': datetime.now(timezone.utc).isoformat(), 'updated_at': datetime.now(timezone.utc).isoformat()},
        {'id': user2_id, 'name': 'Priya Patel', 'email': 'priya@test.com', 'phone': '9876543211',
         'password_hash': hash_password('test123'), 'role': 'user', 'user_type': 'student',
         'kyc_status': 'pending', 'avatar': None, 'is_verified': True,
         'created_at': datetime.now(timezone.utc).isoformat(), 'updated_at': datetime.now(timezone.utc).isoformat()},
        {'id': owner1_id, 'name': 'Vikram Motors', 'email': 'vikram@test.com', 'phone': '9876543212',
         'password_hash': hash_password('test123'), 'role': 'owner', 'user_type': 'fleet',
         'kyc_status': 'approved', 'avatar': None, 'is_verified': True,
         'created_at': datetime.now(timezone.utc).isoformat(), 'updated_at': datetime.now(timezone.utc).isoformat()},
        {'id': owner2_id, 'name': 'Suresh Kumar', 'email': 'suresh@test.com', 'phone': '9876543213',
         'password_hash': hash_password('test123'), 'role': 'owner', 'user_type': 'individual',
         'kyc_status': 'approved', 'avatar': None, 'is_verified': True,
         'created_at': datetime.now(timezone.utc).isoformat(), 'updated_at': datetime.now(timezone.utc).isoformat()},
    ]
    await db.users.insert_many(users)

    for uid in [admin_id, user1_id, user2_id, owner1_id, owner2_id]:
        await db.wallets.insert_one({
            'id': str(uuid.uuid4()), 'user_id': uid,
            'balance': 5000.0 if uid in [user1_id, user2_id] else 0.0,
            'created_at': datetime.now(timezone.utc).isoformat()
        })

    vehicles_data = [
        {'title': 'Hyundai Creta SX', 'description': 'Premium SUV with panoramic sunroof, ventilated seats, and ADAS features. Perfect for family trips.',
         'type': 'car', 'brand': 'Hyundai', 'model': 'Creta SX', 'year': 2024,
         'fuel_type': 'petrol', 'transmission': 'automatic', 'seats': 5,
         'price_per_day': 2500, 'deposit_amount': 5000, 'deposit_required': True, 'booking_amount': 500,
         'location': 'Koramangala, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800', 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800'],
         'features': ['Sunroof', 'Automatic', 'Bluetooth', 'Parking Sensors', 'Cruise Control'],
         'owner_id': owner1_id, 'rating': 4.5, 'total_trips': 23},
        {'title': 'Maruti Swift ZXi+', 'description': 'Sporty hatchback with great mileage. Ideal for city commutes.',
         'type': 'car', 'brand': 'Maruti Suzuki', 'model': 'Swift ZXi+', 'year': 2023,
         'fuel_type': 'petrol', 'transmission': 'manual', 'seats': 5,
         'price_per_day': 1200, 'deposit_amount': 3000, 'deposit_required': False, 'booking_amount': 300,
         'location': 'HSR Layout, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1502877338535-766e1452684a?w=800', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800'],
         'features': ['Apple CarPlay', 'Keyless Entry', 'LED Headlights', 'ABS'],
         'owner_id': owner1_id, 'rating': 4.2, 'total_trips': 45},
        {'title': 'Toyota Fortuner Legender', 'description': 'Luxury SUV with powerful engine and premium interiors.',
         'type': 'car', 'brand': 'Toyota', 'model': 'Fortuner Legender', 'year': 2024,
         'fuel_type': 'diesel', 'transmission': 'automatic', 'seats': 7,
         'price_per_day': 5500, 'deposit_amount': 15000, 'deposit_required': True, 'booking_amount': 1000,
         'location': 'Whitefield, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800'],
         'features': ['4WD', 'Leather Seats', 'Cruise Control', '360 Camera', 'Wireless Charging'],
         'owner_id': owner2_id, 'rating': 4.8, 'total_trips': 12},
        {'title': 'Honda City V CVT', 'description': 'Premium sedan with smooth CVT transmission.',
         'type': 'car', 'brand': 'Honda', 'model': 'City V CVT', 'year': 2023,
         'fuel_type': 'petrol', 'transmission': 'automatic', 'seats': 5,
         'price_per_day': 1800, 'deposit_amount': 4000, 'deposit_required': True, 'booking_amount': 0,
         'location': 'Indiranagar, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1607332623489-e8ddd788072d?w=800', 'https://images.unsplash.com/photo-1485291571150-772bcfc10da5?w=800'],
         'features': ['Lane Watch', 'Sunroof', 'Android Auto', 'Apple CarPlay'],
         'owner_id': owner2_id, 'rating': 4.3, 'total_trips': 34},
        {'title': 'Royal Enfield Classic 350', 'description': 'Iconic cruiser bike for weekend rides and road trips.',
         'type': 'bike', 'brand': 'Royal Enfield', 'model': 'Classic 350', 'year': 2024,
         'fuel_type': 'petrol', 'transmission': 'manual', 'seats': 2,
         'price_per_day': 800, 'deposit_amount': 2000, 'deposit_required': False, 'booking_amount': 200,
         'location': 'MG Road, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800', 'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=800'],
         'features': ['ABS', 'USB Charger', 'Alloy Wheels'],
         'owner_id': owner1_id, 'rating': 4.6, 'total_trips': 67},
        {'title': 'KTM Duke 390', 'description': 'High-performance street bike with aggressive styling.',
         'type': 'bike', 'brand': 'KTM', 'model': 'Duke 390', 'year': 2024,
         'fuel_type': 'petrol', 'transmission': 'manual', 'seats': 2,
         'price_per_day': 1000, 'deposit_amount': 3000, 'deposit_required': True, 'booking_amount': 250,
         'location': 'Electronic City, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800', 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800'],
         'features': ['ABS', 'Quickshifter', 'TFT Display', 'Ride Modes'],
         'owner_id': owner2_id, 'rating': 4.7, 'total_trips': 41},
        {'title': 'Tata Nexon EV Max', 'description': 'Electric SUV with 437km range. Eco-friendly and feature-rich.',
         'type': 'car', 'brand': 'Tata', 'model': 'Nexon EV Max', 'year': 2024,
         'fuel_type': 'electric', 'transmission': 'automatic', 'seats': 5,
         'price_per_day': 2200, 'deposit_amount': 5000, 'deposit_required': True, 'booking_amount': 500,
         'location': 'Jayanagar, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800', 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800'],
         'features': ['Fast Charging', 'Connected Car', 'Ventilated Seats', 'Air Purifier'],
         'owner_id': owner1_id, 'rating': 4.4, 'total_trips': 18},
        {'title': 'Mahindra Thar LX', 'description': 'Adventure-ready 4x4 SUV for off-road and weekend getaways.',
         'type': 'car', 'brand': 'Mahindra', 'model': 'Thar LX', 'year': 2024,
         'fuel_type': 'diesel', 'transmission': 'manual', 'seats': 4,
         'price_per_day': 3500, 'deposit_amount': 8000, 'deposit_required': False, 'booking_amount': 700,
         'location': 'JP Nagar, Bangalore', 'city': 'Bangalore',
         'images': ['https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=800', 'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=800'],
         'features': ['4x4', 'Convertible Top', 'Touchscreen', 'Off-road Modes'],
         'owner_id': owner2_id, 'rating': 4.9, 'total_trips': 28},
    ]

    vehicle_ids = []
    for v in vehicles_data:
        vid = str(uuid.uuid4())
        vehicle_ids.append(vid)
        vehicle = {'id': vid, **v, 'is_available': True, 'approval_status': 'approved',
                   'created_at': datetime.now(timezone.utc).isoformat(),
                   'updated_at': datetime.now(timezone.utc).isoformat()}
        await db.vehicles.insert_one(vehicle)

    bookings_data = [
        {'vehicle_id': vehicle_ids[0], 'user_id': user1_id, 'owner_id': owner1_id,
         'vehicle_title': vehicles_data[0]['title'], 'vehicle_image': vehicles_data[0]['images'][0],
         'start_date': '2025-02-20T10:00:00', 'end_date': '2025-02-22T10:00:00',
         'booking_type': 'self_drive', 'days': 2, 'price_per_day': 2500,
         'total_amount': 5000, 'deposit_amount': 5000, 'commission': 400,
         'owner_payout': 4600, 'status': 'completed', 'payment_status': 'paid'},
        {'vehicle_id': vehicle_ids[2], 'user_id': user1_id, 'owner_id': owner2_id,
         'vehicle_title': vehicles_data[2]['title'], 'vehicle_image': vehicles_data[2]['images'][0],
         'start_date': '2026-03-01T10:00:00', 'end_date': '2026-03-04T10:00:00',
         'booking_type': 'with_driver', 'days': 3, 'price_per_day': 5500,
         'total_amount': 16500, 'deposit_amount': 15000, 'commission': 1320,
         'owner_payout': 15180, 'status': 'confirmed', 'payment_status': 'paid'},
    ]
    for b in bookings_data:
        await db.bookings.insert_one({
            'id': str(uuid.uuid4()), **b, 'cancellation_reason': None,
            'created_at': datetime.now(timezone.utc).isoformat(),
            'updated_at': datetime.now(timezone.utc).isoformat()
        })

    kyc_docs = [
        {'user_id': user1_id, 'document_type': 'aadhaar', 'status': 'approved'},
        {'user_id': user1_id, 'document_type': 'driving_licence', 'status': 'approved'},
        {'user_id': user2_id, 'document_type': 'aadhaar', 'status': 'pending'},
        {'user_id': user2_id, 'document_type': 'student_id', 'status': 'pending'},
        {'user_id': owner1_id, 'document_type': 'aadhaar', 'status': 'approved'},
        {'user_id': owner1_id, 'document_type': 'vehicle_rc', 'status': 'approved'},
    ]
    for doc in kyc_docs:
        await db.kyc_documents.insert_one({
            'id': str(uuid.uuid4()), **doc,
            'document_hash': hashlib.sha256(f"MOCK_{doc['document_type']}".encode()).hexdigest(),
            'admin_notes': 'Auto-approved for demo' if doc['status'] == 'approved' else '',
            'reviewed_by': admin_id if doc['status'] == 'approved' else None,
            'created_at': datetime.now(timezone.utc).isoformat()
        })

    return {
        "message": "Seed data created successfully",
        "credentials": {
            "admin": {"email": "admin@drivex.com", "password": "admin123"},
            "user": {"email": "rahul@test.com", "password": "test123"},
            "student": {"email": "priya@test.com", "password": "test123"},
            "fleet_owner": {"email": "vikram@test.com", "password": "test123"},
            "individual_owner": {"email": "suresh@test.com", "password": "test123"}
        }
    }

# ── App Setup ───────────────────────────────────────────────────
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    await db.users.create_index('email', unique=True)
    await db.users.create_index('id', unique=True)
    await db.vehicles.create_index('id', unique=True)
    await db.vehicles.create_index([('city', 1), ('type', 1), ('approval_status', 1)])
    await db.bookings.create_index('id', unique=True)
    await db.bookings.create_index([('user_id', 1), ('status', 1)])
    await db.bookings.create_index([('owner_id', 1), ('status', 1)])
    await db.kyc_documents.create_index([('user_id', 1)])
    await db.payments.create_index([('user_id', 1)])
    logger.info("DriveX API started")

@app.on_event("shutdown")
async def shutdown():
    client.close()
