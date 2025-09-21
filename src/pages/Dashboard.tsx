import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { AdminDashboard } from "@/components/AdminDashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Package, FileText, Shield, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [recentParcels, setRecentParcels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate('/auth');
      return;
    }

    setUser(session.user);
    await fetchUserData(session.user.id);
    setLoading(false);
  };

  const fetchUserData = async (userId: string) => {
    try {
      // Fetch user profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      setProfile(profileData);

      // Fetch recent parcels for regular users
      if (profileData?.role !== 'admin') {
        const { data: parcelsData } = await supabase
          .from('parcels')
          .select('*')
          .eq('created_by', userId)
          .order('created_at', { ascending: false })
          .limit(5);

        setRecentParcels(parcelsData || []);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {/* Hero Section */}
        <section className="py-16 bg-gradient-to-r from-primary/10 to-primary/5">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center mb-4">
                  <div className="bg-primary p-3 rounded-full mr-4">
                    {profile?.is_admin ? (
                      <Shield className="h-8 w-8 text-primary-foreground" />
                    ) : (
                      <User className="h-8 w-8 text-primary-foreground" />
                    )}
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold text-foreground">
                      {profile?.is_admin ? 'Admin Dashboard' : 'Dashboard'}
                    </h1>
                    <p className="text-muted-foreground">
                      Welcome back, {user?.email}
                      {profile?.is_admin && (
                        <Badge variant="secondary" className="ml-2">Admin</Badge>
                      )}
                    </p>
                  </div>
                </div>
              </div>
              <Button 
                onClick={handleLogout}
                variant="outline"
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </section>

        {/* Dashboard Content */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            {profile?.role === 'admin' ? (
              <AdminDashboard user={user} profile={profile} />
            ) : (
              <div className="max-w-4xl mx-auto">
                <Card>
                  <CardHeader>
                    <CardTitle>Your Recent Parcels</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentParcels.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">
                          No parcels found. Contact admin to create parcels.
                        </p>
                      ) : (
                        recentParcels.map((parcel) => (
                          <div key={parcel.id} className="border rounded-lg p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-mono font-semibold text-primary">{parcel.tracking_id}</p>
                                <p className="text-sm text-muted-foreground">
                                  {parcel.from_country} → {parcel.to_country}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  To: {parcel.receiver_name}
                                </p>
                              </div>
                              <div className="text-right">
                                <Badge variant="outline">{parcel.current_status.replace('_', ' ').toUpperCase()}</Badge>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {new Date(parcel.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;