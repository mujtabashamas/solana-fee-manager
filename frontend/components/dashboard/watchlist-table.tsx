"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface WatchlistItem {
  id: string
  name: string
  symbol: string
  price: number
  change: number
  changePercent: number
  volume: string
  status: "active" | "inactive" | "alert"
  lastUpdated: string
}

const initialWatchlistData: WatchlistItem[] = [
  {
    id: "1",
    name: "Bitcoin",
    symbol: "BTC",
    price: 45234.56,
    change: 1234.56,
    changePercent: 2.8,
    volume: "1.2B",
    status: "active",
    lastUpdated: "2 min ago",
  },
  {
    id: "2",
    name: "Ethereum",
    symbol: "ETH",
    price: 3456.78,
    change: -123.45,
    changePercent: -3.4,
    volume: "890M",
    status: "alert",
    lastUpdated: "1 min ago",
  },
  {
    id: "3",
    name: "Cardano",
    symbol: "ADA",
    price: 1.23,
    change: 0.05,
    changePercent: 4.2,
    volume: "234M",
    status: "active",
    lastUpdated: "3 min ago",
  },
  {
    id: "4",
    name: "Solana",
    symbol: "SOL",
    price: 98.76,
    change: 0.0,
    changePercent: 0.0,
    volume: "156M",
    status: "inactive",
    lastUpdated: "5 min ago",
  },
]

export function WatchlistTable() {
  const [watchlistData, setWatchlistData] = useState<WatchlistItem[]>(initialWatchlistData)

  const removeItem = (id: string) => {
    setWatchlistData((prev) => prev.filter((item) => item.id !== id))
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Active</Badge>
      case "alert":
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">Alert</Badge>
      case "inactive":
        return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">Inactive</Badge>
      default:
        return <Badge>Unknown</Badge>
    }
  }

  const getTrendIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4 text-green-400" />
    if (change < 0) return <TrendingDown className="h-4 w-4 text-red-400" />
    return <Minus className="h-4 w-4 text-gray-400" />
  }

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
      <CardHeader>
        <CardTitle className="text-foreground">Watchlist Items</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="border-primary/20">
              <TableHead className="text-muted-foreground">Asset</TableHead>
              <TableHead className="text-muted-foreground">Price</TableHead>
              <TableHead className="text-muted-foreground">Change</TableHead>
              <TableHead className="text-muted-foreground">Volume</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">Last Updated</TableHead>
              <TableHead className="text-muted-foreground w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {watchlistData.map((item) => (
              <TableRow key={item.id} className="border-primary/20 hover:bg-primary/5">
                <TableCell>
                  <div>
                    <div className="font-medium text-foreground">{item.name}</div>
                    <div className="text-sm text-muted-foreground">{item.symbol}</div>
                  </div>
                </TableCell>
                <TableCell className="text-foreground font-mono">${item.price.toLocaleString()}</TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    {getTrendIcon(item.change)}
                    <div>
                      <div
                        className={`font-medium ${
                          item.change > 0 ? "text-green-400" : item.change < 0 ? "text-red-400" : "text-gray-400"
                        }`}
                      >
                        {item.change > 0 ? "+" : ""}${item.change.toFixed(2)}
                      </div>
                      <div
                        className={`text-sm ${
                          item.changePercent > 0
                            ? "text-green-400"
                            : item.changePercent < 0
                              ? "text-red-400"
                              : "text-gray-400"
                        }`}
                      >
                        {item.changePercent > 0 ? "+" : ""}
                        {item.changePercent}%
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{item.volume}</TableCell>
                <TableCell>{getStatusBadge(item.status)}</TableCell>
                <TableCell className="text-muted-foreground">{item.lastUpdated}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-card border-primary/20">
                      <DropdownMenuItem className="text-foreground hover:bg-primary/10">Edit</DropdownMenuItem>
                      <DropdownMenuItem className="text-foreground hover:bg-primary/10">Set Alert</DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-400 hover:bg-red-500/10"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
