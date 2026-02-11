import requests
import sys
import json
from datetime import datetime

class DriveXAPITester:
    def __init__(self, base_url="https://vehicle-booking-15.preview.emergentagent.com"):
        self.base_url = base_url
        self.tokens = {}
        self.test_users = {
            'admin': {'email': 'admin@drivex.com', 'password': 'admin123'},
            'user': {'email': 'rahul@test.com', 'password': 'test123'},
            'owner': {'email': 'vikram@test.com', 'password': 'test123'},
            'student': {'email': 'priya@test.com', 'password': 'test123'}
        }
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details="", expected_status=None, actual_status=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED {details}")
        else:
            self.failed_tests.append({'name': name, 'details': details, 'expected': expected_status, 'actual': actual_status})
            print(f"❌ {name}: FAILED {details}")

    def make_request(self, method, endpoint, expected_status=200, data=None, token=None, test_name=""):
        """Make HTTP request and return response"""
        url = f"{self.base_url}/api/{endpoint}" if not endpoint.startswith('http') else endpoint
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            
            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success and test_name:
                try:
                    error_details = response.json()
                    details += f" | Error: {error_details.get('detail', 'Unknown error')}"
                except:
                    details += f" | Response: {response.text[:100]}"
            
            self.log_test(test_name, success, details, expected_status, response.status_code)
            
            return success, response.json() if response.content else {}
            
        except Exception as e:
            if test_name:
                self.log_test(test_name, False, f"Exception: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication...")
        
        # Test login for each user type
        for role, creds in self.test_users.items():
            success, response = self.make_request(
                'POST', 'auth/login', 200, creds, 
                test_name=f"Login {role}"
            )
            if success and 'token' in response:
                self.tokens[role] = response['token']
            
        # Test /auth/me endpoint with valid token
        if 'user' in self.tokens:
            self.make_request(
                'GET', 'auth/me', 200, token=self.tokens['user'],
                test_name="Get current user profile"
            )

    def test_vehicles_api(self):
        """Test vehicle-related endpoints"""
        print("\n🚗 Testing Vehicle APIs...")
        
        # Test public vehicle listing
        self.make_request('GET', 'vehicles', 200, test_name="Get vehicles list")
        
        # Test vehicle search with filters
        self.make_request('GET', 'vehicles?type=car&city=Bangalore', 200, test_name="Search vehicles with filters")
        
        # Get a specific vehicle (we'll need to get a vehicle ID first)
        success, vehicles_response = self.make_request('GET', 'vehicles?limit=1', 200)
        if success and vehicles_response.get('vehicles'):
            vehicle_id = vehicles_response['vehicles'][0]['id']
            self.make_request('GET', f'vehicles/{vehicle_id}', 200, test_name="Get vehicle details")

    def test_owner_apis(self):
        """Test owner-specific endpoints"""
        if 'owner' not in self.tokens:
            print("\n❌ Owner token not available, skipping owner tests")
            return
            
        print("\n👨‍💼 Testing Owner APIs...")
        
        # Test owner vehicle listing
        self.make_request(
            'GET', 'owner/vehicles', 200, 
            token=self.tokens['owner'], test_name="Get owner vehicles"
        )
        
        # Test owner bookings
        self.make_request(
            'GET', 'owner/bookings', 200, 
            token=self.tokens['owner'], test_name="Get owner bookings"
        )
        
        # Test owner earnings
        self.make_request(
            'GET', 'owner/earnings', 200, 
            token=self.tokens['owner'], test_name="Get owner earnings"
        )

    def test_user_apis(self):
        """Test user-specific endpoints"""
        if 'user' not in self.tokens:
            print("\n❌ User token not available, skipping user tests")
            return
            
        print("\n👤 Testing User APIs...")
        
        # Test user bookings
        self.make_request(
            'GET', 'bookings', 200, 
            token=self.tokens['user'], test_name="Get user bookings"
        )
        
        # Test KYC status
        self.make_request(
            'GET', 'kyc/status', 200, 
            token=self.tokens['user'], test_name="Get KYC status"
        )
        
        # Test wallet
        self.make_request(
            'GET', 'wallet', 200, 
            token=self.tokens['user'], test_name="Get wallet balance"
        )
        
        # Test payment history
        self.make_request(
            'GET', 'payments/history', 200, 
            token=self.tokens['user'], test_name="Get payment history"
        )

    def test_admin_apis(self):
        """Test admin-specific endpoints"""
        if 'admin' not in self.tokens:
            print("\n❌ Admin token not available, skipping admin tests")
            return
            
        print("\n👨‍💻 Testing Admin APIs...")
        
        # Test admin stats
        self.make_request(
            'GET', 'admin/stats', 200, 
            token=self.tokens['admin'], test_name="Get admin stats"
        )
        
        # Test admin users list
        self.make_request(
            'GET', 'admin/users', 200, 
            token=self.tokens['admin'], test_name="Get users list"
        )
        
        # Test KYC reviews
        self.make_request(
            'GET', 'admin/kyc-reviews', 200, 
            token=self.tokens['admin'], test_name="Get KYC reviews"
        )
        
        # Test admin vehicles
        self.make_request(
            'GET', 'admin/vehicles', 200, 
            token=self.tokens['admin'], test_name="Get admin vehicles"
        )
        
        # Test admin bookings
        self.make_request(
            'GET', 'admin/bookings', 200, 
            token=self.tokens['admin'], test_name="Get admin bookings"
        )

    def test_booking_flow(self):
        """Test booking creation and management"""
        if 'user' not in self.tokens:
            print("\n❌ User token not available, skipping booking tests")
            return
            
        print("\n📅 Testing Booking Flow...")
        
        # Get a vehicle first
        success, vehicles_response = self.make_request('GET', 'vehicles?limit=1', 200)
        if not success or not vehicles_response.get('vehicles'):
            print("❌ No vehicles available for booking test")
            return
            
        vehicle_id = vehicles_response['vehicles'][0]['id']
        
        # Create a booking
        booking_data = {
            'vehicle_id': vehicle_id,
            'start_date': '2026-03-15T10:00:00',
            'end_date': '2026-03-17T10:00:00',
            'booking_type': 'self_drive'
        }
        
        success, booking_response = self.make_request(
            'POST', 'bookings', 201, booking_data,
            token=self.tokens['user'], test_name="Create booking"
        )
        
        if success and booking_response.get('id'):
            booking_id = booking_response['id']
            
            # Test payment initiation (mocked)
            payment_data = {
                'booking_id': booking_id,
                'amount': booking_response.get('total_amount', 5000),
                'type': 'booking'
            }
            
            self.make_request(
                'POST', 'payments/initiate', 200, payment_data,
                token=self.tokens['user'], test_name="Initiate payment (mocked)"
            )

    def test_kyc_submission(self):
        """Test KYC document submission"""
        if 'student' not in self.tokens:
            print("\n❌ Student token not available, skipping KYC tests")
            return
            
        print("\n📄 Testing KYC Submission...")
        
        kyc_data = {
            'document_type': 'student_id',
            'document_number': 'ST123456789'
        }
        
        self.make_request(
            'POST', 'kyc/submit', 200, kyc_data,
            token=self.tokens['student'], test_name="Submit KYC document"
        )

    def test_seed_data(self):
        """Test seed data endpoint"""
        print("\n🌱 Testing Seed Data...")
        
        self.make_request('POST', 'seed', 200, test_name="Create seed data")

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting DriveX Backend API Tests...")
        print(f"📍 Testing against: {self.base_url}")
        
        # Test in logical order
        self.test_seed_data()
        self.test_auth_flow()
        self.test_vehicles_api()
        self.test_user_apis()
        self.test_owner_apis()
        self.test_admin_apis()
        self.test_booking_flow()
        self.test_kyc_submission()
        
        # Print summary
        print(f"\n📊 Test Results Summary:")
        print(f"   Total Tests: {self.tests_run}")
        print(f"   Passed: {self.tests_passed}")
        print(f"   Failed: {len(self.failed_tests)}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests Details:")
            for test in self.failed_tests:
                print(f"   • {test['name']}: {test['details']}")
        
        return len(self.failed_tests) == 0

def main():
    """Main test function"""
    tester = DriveXAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())