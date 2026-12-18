import React from "react";
import { KitchenPortal } from "./components/KitchenPortal";
import Navbar from "@/src/components/common/Navbar";

const KitchenPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2226] relative">
      <Navbar />
      <main className="max-w-7xl mx-auto py-4">
        <KitchenPortal />
      </main>
    </div>
  );
};

export default KitchenPage;
