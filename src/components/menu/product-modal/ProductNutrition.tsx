"use client";

import React from "react";
import { NutritionInfo } from "@/types";

export function ProductNutrition({ nutrition }: { nutrition?: NutritionInfo }) {
  if (!nutrition) return null;

  return (
    <div className="border-t border-[#C6A46A]/35 pt-4">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#39231C]/70">
        Nutritional Profile
      </p>
      <div className="grid grid-cols-4 divide-x divide-[#C6A46A]/40 rounded-xl border border-[#C6A46A]/40 bg-[#EAE0CE]/45 py-2.5 text-center">
        <div>
          <p className="text-xs font-bold text-[#39231C]">
            {nutrition.calories} kcal
          </p>
          <p className="text-[10px] uppercase tracking-wider text-[#302B29]/70">
            Calories
          </p>
        </div>
        <div>
          <p className="text-xs font-bold text-[#39231C]">{nutrition.protein}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#302B29]/70">
            Protein
          </p>
        </div>
        <div>
          <p className="text-xs font-bold text-[#39231C]">{nutrition.carbs}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#302B29]/70">
            Carbs
          </p>
        </div>
        <div>
          <p className="text-xs font-bold text-[#39231C]">{nutrition.fat}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#302B29]/70">
            Fat
          </p>
        </div>
      </div>
    </div>
  );
}
