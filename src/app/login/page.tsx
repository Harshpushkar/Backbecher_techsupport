"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setIsLoading(true);

    setTimeout(() => {
      router.push("/dashboard");
    }, 1400);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 lg:flex-row lg:items-center">
        <div className="flex-1 space-y-6">
          <Badge tone="neutral" className="bg-white shadow-sm">
            Login to unlock your Strategic Attendance Console
          </Badge>
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Bunk Smart. Stay Above 75%.
          </h1>
          <p className="max-w-md text-sm text-neutral-600">
            Use your college ID to access a live simulation of your attendance.
            No credentials are verified in this demo. Everything runs on
            generated data so you can experiment freely.
          </p>
          <div className="grid max-w-md grid-cols-3 gap-3 text-xs text-neutral-600">
            <div className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
              <div className="text-[11px] font-medium text-neutral-600">
                Safe bunks
              </div>
              <div className="mt-1 text-lg font-semibold text-neutral-900">
                3
              </div>
              <div className="mt-1 text-[11px] text-neutral-500">
                Based on your current trajectory
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
              <div className="text-[11px] font-medium text-neutral-600">
                Risk threshold
              </div>
              <div className="mt-1 text-lg font-semibold text-neutral-900">
                75%
              </div>
              <div className="mt-1 text-[11px] text-neutral-500">
                Every simulation anchored to this mark
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
              <div className="text-[11px] font-medium text-neutral-600">
                Recovery boost
              </div>
              <div className="mt-1 text-lg font-semibold text-neutral-900">
                +5%
              </div>
              <div className="mt-1 text-[11px] text-neutral-500">
                Projected over future full attendance
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1">
          <Card className="mx-auto w-full max-w-md border-neutral-200 bg-white shadow-xl shadow-neutral-300/40">
            <CardHeader className="space-y-1">
              <CardTitle className="text-lg font-semibold text-neutral-900">
                Login to BunkerOS
              </CardTitle>
              <p className="text-xs text-neutral-500">
                Enter any valid-looking college ID to explore the dashboard.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="collegeId">College ID</Label>
                  <Input
                    id="collegeId"
                    name="collegeId"
                    placeholder="23BCS1234"
                    autoComplete="username"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="flex w-full items-center justify-center gap-2"
                  disabled={isLoading}
                >
                  {isLoading && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-black" />
                  )}
                  {isLoading ? "Simulating your dashboard..." : "Login"}
                </Button>
                <p className="text-[11px] text-neutral-500">
                  This is a demo experience. Your credentials are not stored or
                  sent anywhere.
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
