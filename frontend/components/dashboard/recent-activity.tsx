import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const activities = [
  {
    id: 1,
    action: "User registered",
    user: "john@example.com",
    time: "2 minutes ago",
  },
  {
    id: 2,
    action: "Payment processed",
    user: "sarah@example.com",
    time: "5 minutes ago",
  },
  {
    id: 3,
    action: "New watchlist item",
    user: "mike@example.com",
    time: "10 minutes ago",
  },
  {
    id: 4,
    action: "Profile updated",
    user: "emma@example.com",
    time: "15 minutes ago",
  },
]

export function RecentActivity() {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
      <CardHeader>
        <CardTitle className="text-foreground">Recent Activity</CardTitle>
        <CardDescription>Latest system activities</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{activity.action}</p>
                <p className="text-xs text-muted-foreground">{activity.user}</p>
              </div>
              <p className="text-xs text-muted-foreground">{activity.time}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
