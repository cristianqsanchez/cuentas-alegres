"use client"

import { useMemo } from "react"
import { useQueryState } from "nuqs"
import {
  parseAsInteger,
  parseAsFloat,
  parseAsBoolean,
  parseAsString,
} from "nuqs"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"

import {
  Table,

  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ModeToggle } from "./components/ui/mode-toggle"

type ViewMode = "mensual" | "quincenal"

/* =======================

   Utils
======================= */

function calculateMonthsBetween(startDate: Date, targetDate: Date): number {

  const diffTime = targetDate.getTime() - startDate.getTime()
  const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30))
  return Math.max(1, diffMonths)
}

function formatDateForInput(date: Date): string {

  return date.toISOString().split("T")[0]
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value)

/* =======================
   Component
======================= */

export default function App() {
  /* =======================
     URL state (nuqs)
  ======================= */

  const [pricePerPerson, setPricePerPerson] = useQueryState(
    "precio",
    parseAsInteger.withDefault(0)
  )

  const [numberOfPeople, setNumberOfPeople] = useQueryState(
    "personas",
    parseAsInteger.withDefault(1)
  )

  const [interestRate, setInterestRate] = useQueryState(
    "interes",

    parseAsFloat.withDefault(0)
  )

  const [isCompoundInterest, setIsCompoundInterest] = useQueryState(

    "compuesto",
    parseAsBoolean.withDefault(true)
  )


  const [startDate, setStartDate] = useQueryState(
    "inicio",

    parseAsString.withDefault(formatDateForInput(new Date()))
  )

  const [targetDate, setTargetDate] = useQueryState(
    "fecha",
    parseAsString.withDefault("")
  )

  const [viewMode, setViewMode] = useQueryState<ViewMode>(
    "vista",
    parseAsString.withDefault("mensual") as any
  )

  /* =======================
     Derived values
  ======================= */

  const months = useMemo(() => {
    if (!startDate || !targetDate) return 0
    return calculateMonthsBetween(new Date(startDate), new Date(targetDate))
  }, [startDate, targetDate])

  const totalGoal = pricePerPerson * numberOfPeople

  const savingOptionsPerPerson = useMemo(() => {
    if (pricePerPerson <= 0 || months <= 0) {
      return { weekly: 0, biweekly: 0, monthly: 0 }
    }

    return {
      weekly: pricePerPerson / (months * 4),

      biweekly: pricePerPerson / (months * 2),
      monthly: pricePerPerson / months,
    }
  }, [pricePerPerson, months])

  const savingOptionsTotal = useMemo(() => {
    if (totalGoal <= 0 || months <= 0) {
      return { weekly: 0, biweekly: 0, monthly: 0 }
    }

    return {
      weekly: totalGoal / (months * 4),
      biweekly: totalGoal / (months * 2),
      monthly: totalGoal / months,
    }
  }, [totalGoal, months])

  const tableData = useMemo(() => {
    if (totalGoal <= 0 || months <= 0) return []

    const periods = viewMode === "mensual" ? months : months * 2
    const periodsPerYear = viewMode === "mensual" ? 12 : 24
    const ratePerPeriod = interestRate / 100 / periodsPerYear
    const savingPerPeriod =
      viewMode === "mensual"
        ? savingOptionsTotal.monthly
        : savingOptionsTotal.biweekly

    let accumulated = 0
    let totalInterest = 0

    return Array.from({ length: periods }, (_, i) => {
      accumulated += savingPerPeriod

      let periodInterest = 0
      if (isCompoundInterest) {

        periodInterest = accumulated * ratePerPeriod
        accumulated += periodInterest
      } else {
        periodInterest = savingPerPeriod * (i + 1) * ratePerPeriod - totalInterest
      }

      totalInterest += periodInterest

      return {
        period: i + 1,
        accumulatedBase: isCompoundInterest
          ? accumulated - totalInterest
          : accumulated,
        interestAccumulated: totalInterest,
        totalWithInterest: isCompoundInterest
          ? accumulated
          : accumulated + totalInterest,
      }
    })
  }, [
    totalGoal,
    months,
    viewMode,
    interestRate,
    isCompoundInterest,
    savingOptionsTotal,

  ])

  const summary = useMemo(() => {
    if (!tableData.length)
      return { totalSaved: 0, totalInterest: 0, netTotal: 0 }

    const last = tableData[tableData.length - 1]
    return {
      totalSaved: last.accumulatedBase,
      totalInterest: last.interestAccumulated,
      netTotal: last.totalWithInterest,
    }
  }, [tableData])


  /* =======================

     UI
  ======================= */

  return (
    <div className="space-y-6 md:grid md:place-content-center md:py-20">
      {/* Datos */}
      <Card>
        <CardHeader className="flex justify-between items-center">
          <CardTitle>Datos del viaje</CardTitle>
          <ModeToggle />
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            <div className="space-y-2">
              <Label htmlFor="pricePerPerson">Valor por persona</Label>
              <Input
                id="pricePerPerson"

                type="number"
                min="0"
                value={pricePerPerson || ""}
                onChange={(e) => setPricePerPerson(Number(e.target.value))}
                placeholder="0"
              />
            </div>


            <div className="space-y-2">
              <Label htmlFor="numberOfPeople">Número de personas</Label>
              <Input
                type="number"
                min="1"
                value={numberOfPeople === 0 ? "" : numberOfPeople}
                onChange={(e) => {
                  const value = e.target.value
                  setNumberOfPeople(value === "" ? 0 : Number(value))
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="interestRate">% Interés anual</Label>
              <Input
                id="interestRate"
                type="number"
                min="0"
                step="0.1"
                value={interestRate || ""}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate">Fecha inicio ahorro</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />

            </div>

            <div className="space-y-2">
              <Label htmlFor="targetDate">Fecha del viaje</Label>

              <Input
                id="targetDate"
                type="date"
                min={startDate}
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <Label>Tipo de interés:</Label>
            <div className="flex gap-2">
              <Badge
                variant={isCompoundInterest ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setIsCompoundInterest(true)}
              >
                Compuesto
              </Badge>
              <Badge
                variant={!isCompoundInterest ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setIsCompoundInterest(false)}
              >
                Simple
              </Badge>
            </div>
          </div>

          {totalGoal > 0 && targetDate && (
            <div className="mt-4 p-3 bg-muted rounded-lg flex flex-wrap gap-4">
              <p className="text-sm text-muted-foreground">
                Meta total: <span className="font-semibold text-foreground">{formatCurrency(totalGoal)}</span>
              </p>
              <p className="text-sm text-muted-foreground">

                Tiempo: <span className="font-semibold text-foreground">{months} {months === 1 ? "mes" : "meses"}</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {totalGoal > 0 && months > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Opciones de ahorro por persona</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="p-4 border rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">Semanal</p>
                <p className="text-xl font-semibold">{formatCurrency(savingOptionsPerPerson.weekly)}</p>
              </div>
              <div className="p-4 border rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">Quincenal</p>
                <p className="text-xl font-semibold">{formatCurrency(savingOptionsPerPerson.biweekly)}</p>
              </div>
              <div className="p-4 border rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">Mensual</p>
                <p className="text-xl font-semibold">{formatCurrency(savingOptionsPerPerson.monthly)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {totalGoal > 0 && months > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Proyección de ahorro</CardTitle>
              <div className="flex gap-2">
                <Badge

                  variant={viewMode === "mensual" ? "default" : "outline"}

                  className="cursor-pointer"
                  onClick={() => setViewMode("mensual")}
                >
                  Mensual
                </Badge>
                <Badge
                  variant={viewMode === "quincenal" ? "default" : "outline"}
                  className="cursor-pointer"

                  onClick={() => setViewMode("quincenal")}
                >
                  Quincenal
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden">
              <div className="max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{viewMode === "mensual" ? "Mes" : "Quincena"}</TableHead>

                      <TableHead className="text-right">Acumulado</TableHead>
                      <TableHead className="text-right">Interés acumulado</TableHead>

                      <TableHead className="text-right">Total con interés</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableData.map((row) => (
                      <TableRow key={row.period}>
                        <TableCell>{row.period}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.accumulatedBase)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.interestAccumulated)}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(row.totalWithInterest)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Summary */}
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <div className="grid gap-2 sm:grid-cols-3">

                <div>
                  <p className="text-sm text-muted-foreground">Total ahorrado</p>
                  <p className="text-lg font-semibold">{formatCurrency(summary.totalSaved)}</p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Interés total</p>
                  <p className="text-lg font-semibold text-green-600">{formatCurrency(summary.totalInterest)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total neto</p>
                  <p className="text-lg font-semibold">{formatCurrency(summary.netTotal)}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

