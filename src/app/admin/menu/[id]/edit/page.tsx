"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { menuService } from "@/services";
import { MenuItem } from "@/types";
import { DishEditorForm } from "@/components/admin/DishEditorForm";
import { Button, ErrorState } from "@/components/ui";

export default function EditDishPage() {
  const params = useParams<{ id: string }>();
  const dishId = params?.id ?? "";

  const [dish, setDish] = useState<MenuItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    menuService
      .getMenuById(dishId)
      .then((res) => {
        if (active) {
          setDish(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Dish not found.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dishId]);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-[#6E5248]">
        Loading dish details...
      </div>
    );
  }

  if (error || !dish) {
    return (
      <div className="mx-auto max-w-lg py-12 space-y-4">
        <ErrorState message={error || "Dish not found."} />
        <div className="text-center">
          <Link href="/admin/menu">
            <Button variant="primary">Back to Menu Management</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <DishEditorForm mode="edit" initialDish={dish} />;
}
