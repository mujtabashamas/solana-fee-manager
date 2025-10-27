import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function AnalyticsCards() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
        <CardHeader>
          <CardTitle className="text-foreground">Performance</CardTitle>
          <CardDescription>System performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-primary">98.5%</div>
          <p className="text-xs text-muted-foreground">Uptime this month</p>
        </CardContent>
      </Card>

      <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
        <CardHeader>
          <CardTitle className="text-foreground">Engagement</CardTitle>
          <CardDescription>User engagement metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-primary">4.2m</div>
          <p className="text-xs text-muted-foreground">Page views this week</p>
        </CardContent>
      </Card>

      <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
        <CardHeader>
          <CardTitle className="text-foreground">Conversion</CardTitle>
          <CardDescription>Conversion rate metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-primary">3.2%</div>
          <p className="text-xs text-muted-foreground">Conversion rate</p>
        </CardContent>
      </Card>
    </div>
  )
}
