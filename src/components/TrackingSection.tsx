import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Search, Package, Truck, CheckCircle, Clock, MapPin } from "lucide-react";
import InvoiceGenerator from "./InvoiceGenerator";

interface TrackingResult {
  tracking_id: string;
  sender_name: string;
  receiver_name: string;
  current_status: string;
  from_country: string;
  to_country: string;
  status_timeline: any[];
  live_route: boolean;
  route_checkpoints: any[];
}

const statusIcons = {
  created: Clock,
  picked_up: Package,
  in_transit: Truck,
  customs: MapPin,
  out_for_delivery: Truck,
  delivered: CheckCircle,
};

const statusColors = {
  created: "bg-yellow-100 text-yellow-800",
  picked_up: "bg-blue-100 text-blue-800", 
  in_transit: "bg-purple-100 text-purple-800",
  customs: "bg-orange-100 text-orange-800",
  out_for_delivery: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
};

export const TrackingSection = () => {
  const [trackingQuery, setTrackingQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState<TrackingResult | null>(null);
  const { toast } = useToast();

  const handleTrackParcel = async () => {
    if (!trackingQuery.trim()) {
      toast({
        title: "Please enter tracking ID or phone number",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      let data = null;

      // First try searching by tracking ID
      const { data: parcelData } = await supabase
        .from('parcels')
        .select('*')
        .eq('tracking_id', trackingQuery.trim())
        .single();

      if (parcelData) {
        data = parcelData;
      } else {
        // If not found, try searching by phone number
        const { data: phoneData } = await supabase
          .from('parcels')
          .select('*')
          .or(`sender_phone.eq.${trackingQuery.trim()},receiver_phone.eq.${trackingQuery.trim()}`)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (phoneData) {
          data = phoneData;
        }
      }

      if (data) {
        setTrackingResult({
          tracking_id: data.tracking_id,
          sender_name: data.sender_name,
          receiver_name: data.receiver_name,
          current_status: data.current_status,
          from_country: data.from_country,
          to_country: data.to_country,
          status_timeline: data.status_timeline || [],
          live_route: data.live_route || false,
          route_checkpoints: data.route_checkpoints || [],
        });

        toast({
          title: "Parcel found!",
          description: `Status: ${data.current_status}`,
        });
      } else {
        toast({
          title: "Parcel not found",
          description: "Please check your tracking ID or phone number and try again.",
          variant: "destructive",
        });
        setTrackingResult(null);
      }
    } catch (error) {
      console.error('Tracking error:', error);
      toast({
        title: "Error",
        description: "Unable to track parcel. Please try again.",
        variant: "destructive",
      });
      setTrackingResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const StatusIcon = trackingResult ? statusIcons[trackingResult.current_status as keyof typeof statusIcons] || Clock : Clock;

  return (
    <section className="py-20 bg-gradient-to-br from-primary/5 via-background to-accent/10 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full -translate-y-24 translate-x-24 blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full translate-y-24 -translate-x-24 blur-3xl"></div>
      
      <div className="container mx-auto px-4 relative">
        <div className="max-w-4xl mx-auto">
          {/* Tracking Input */}
          <Card className="mb-8 shadow-lg border-0 bg-card/80 backdrop-blur-sm">
            <CardHeader className="text-center pb-8">
              <div className="flex justify-center mb-6">
                <div className="bg-gradient-to-br from-primary to-primary/80 p-5 rounded-2xl shadow-lg">
                  <Search className="h-10 w-10 text-white" />
                </div>
              </div>
              <CardTitle className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Track Your Parcel
              </CardTitle>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto mt-4">
                Enter your tracking ID (12 digits) or phone number to get real-time updates on your shipment
              </p>
            </CardHeader>
            <CardContent className="pt-0 pb-8">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Input
                    placeholder="Enter tracking ID (12 digits) or phone number..."
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                    className="h-16 text-lg pl-6 pr-14 border-2 border-primary/20 focus:border-primary focus:ring-primary/20 rounded-2xl bg-background shadow-sm transition-all duration-200 placeholder:text-muted-foreground/60"
                    onKeyPress={(e) => e.key === 'Enter' && handleTrackParcel()}
                  />
                  <Search className="absolute right-5 top-1/2 transform -translate-y-1/2 h-6 w-6 text-muted-foreground/60" />
                </div>
                <Button 
                  onClick={handleTrackParcel}
                  disabled={isLoading}
                  size="lg"
                  className="h-16 px-12 bg-gradient-to-r from-primary via-primary to-primary/90 hover:from-primary/90 hover:via-primary/80 hover:to-primary/70 text-white font-semibold text-lg rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5 disabled:hover:transform-none"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-3 border-white border-t-transparent mr-3"></div>
                      Tracking...
                    </>
                  ) : (
                    <>
                      <Search className="mr-3 h-5 w-5" />
                      Track Parcel
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tracking Results */}
          {trackingResult && (
            <Card className="shadow-xl border-0 bg-card/90 backdrop-blur-sm overflow-hidden">
              <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-1">
                <CardHeader className="bg-card rounded-t-lg">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-bold text-foreground">Parcel Details</CardTitle>
                    <Badge 
                      className={`${statusColors[trackingResult.current_status as keyof typeof statusColors] || "bg-gray-100 text-gray-800"} px-4 py-2 rounded-full font-semibold text-sm`}
                    >
                      <StatusIcon className="w-4 h-4 mr-2" />
                      {trackingResult.current_status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                </CardHeader>
              </div>
              <CardContent className="space-y-6">
                {/* Parcel Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Tracking ID</p>
                    <p className="font-mono font-semibold">{trackingResult.tracking_id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Route</p>
                    <p className="font-semibold">{trackingResult.from_country} → {trackingResult.to_country}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Sender</p>
                    <p className="font-semibold">{trackingResult.sender_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Receiver</p>
                    <p className="font-semibold">{trackingResult.receiver_name}</p>
                  </div>
                </div>

                {/* Status Timeline */}
                {trackingResult.status_timeline.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-4">Tracking History</h3>
                    <div className="space-y-3">
                      {trackingResult.status_timeline.map((event, index) => {
                        const EventIcon = statusIcons[event.status as keyof typeof statusIcons] || Clock;
                        return (
                          <div key={index} className="flex items-start gap-3">
                            <div className="bg-primary/10 p-2 rounded-full">
                              <EventIcon className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{event.status.replace('_', ' ').toUpperCase()}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(event.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Live Route Map Placeholder */}
                {trackingResult.live_route && trackingResult.route_checkpoints.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-4">Live Route</h3>
                    <div className="bg-muted/50 rounded-lg p-6 text-center">
                      <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">Live route map with {trackingResult.route_checkpoints.length} checkpoints</p>
                    </div>
                  </div>
                )}

                {/* Invoice Generation Section */}
                <div>
                  <InvoiceGenerator 
                    trackingId={trackingResult.tracking_id}
                    senderName={trackingResult.sender_name}
                    receiverName={trackingResult.receiver_name}
                    fromCountry={trackingResult.from_country}
                    toCountry={trackingResult.to_country}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
};