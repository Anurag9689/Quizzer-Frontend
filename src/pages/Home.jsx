import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import { Header, Footer } from '@/components/layout';

export default function Home() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      navigate(`/${currentUser.role}/dashboard`);
    }
  }, [currentUser, navigate]);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />
      
      <main className="flex-1 px-4 py-6 max-w-md mx-auto w-full">
        {/* Hero Section */}
        <section className="text-center mb-10">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Test Your Knowledge in Real-Time
            </h1>
            <p className="text-gray-600">
              Join exciting quiz competitions or create your own with Quizzer
            </p>
          </div>
          
          <div className="flex flex-col space-y-4">
            <Button
              variant="primary"
              onClick={() => navigate('/login')}
              fullWidth
            >
              Login
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/register')}
              fullWidth
            >
              Register
            </Button>
          </div>
        </section>
        
        {/* Features Section */}
        <section className="mb-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Why Choose Quizzer?</h2>
          
          <div className="grid gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-4xl mb-4">🎯</div>
              <h3 className="font-medium text-lg mb-2">Fast Competitions</h3>
              <p className="text-gray-600 text-sm">
                Join quizzes instantly with just a code or QR scan
              </p>
            </div>
            
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="font-medium text-lg mb-2">Real-time Analytics</h3>
              <p className="text-gray-600 text-sm">
                Track your performance with detailed insights
              </p>
            </div>
            
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-4xl mb-4">🏆</div>
              <h3 className="font-medium text-lg mb-2">Leaderboards</h3>
              <p className="text-gray-600 text-sm">
                Compete with others and climb the ranks
              </p>
            </div>
          </div>
        </section>
        
        {/* Testimonials/Quick Stats */}
        <section className="mb-8">
          <div className="bg-indigo-50 p-6 rounded-xl">
            <h3 className="font-medium text-indigo-900 mb-2">Join Our Community</h3>
            <div className="flex justify-between text-indigo-800">
              <div className="text-center">
                <div className="font-bold text-xl">500+</div>
                <div className="text-xs">Active Teachers</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-xl">10K+</div>
                <div className="text-xs">Students</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-xl">1K+</div>
                <div className="text-xs">Quizzes Daily</div>
              </div>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}