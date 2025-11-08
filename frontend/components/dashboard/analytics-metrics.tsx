import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const metrics = [
  {
    title: "Page Views",
    value: "1,234,567",
    change: "+12.5%",
    period: "vs last month",
  },
  {
    title: "Unique Visitors",
    value: "456,789",
    change: "+8.2%",
    period: "vs last month",
  },
  {
    title: "Bounce Rate",
    value: "23.4%",
    change: "-2.1%",
    period: "vs last month",
  },
  {
    title: "Session Duration",
    value: "4m 32s",
    change: "+15.3%",
    period: "vs last month",
  },
]

export function AnalyticsMetrics() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.title} className="bg-card/50 backdrop-blur-sm border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{metric.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{metric.value}</div>
            <p className="text-xs text-primary">
              {metric.change} {metric.period}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
