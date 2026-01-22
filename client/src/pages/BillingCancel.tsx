import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function BillingCancel() {
  return (
    <Layout>
      <div className="max-w-2xl mx-auto py-12">
        <Card>
          <CardHeader className="text-center pb-8">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-gray-100 p-4">
                <XCircle className="w-12 h-12 text-gray-600" />
              </div>
            </div>
            <CardTitle className="text-3xl font-display">
              Checkout Cancelled
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Your subscription was not completed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">
                No worries! You can upgrade anytime you're ready.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Link href="/pricing">
                  <Button size="lg" className="w-full sm:w-auto">
                    View Plans
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            </div>

            <div className="border-t pt-6 mt-6">
              <h3 className="font-semibold mb-3">Why upgrade?</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>✓ Create unlimited lead capture forms</li>
                <li>✓ Collect unlimited leads per month</li>
                <li>✓ Priority support from our team</li>
                <li>✓ Advanced analytics and insights</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
