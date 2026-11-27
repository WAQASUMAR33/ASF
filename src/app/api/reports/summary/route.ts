import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const STATION_ADMIN_MAP: Record<string, 'Central' | 'North' | 'South' | 'East' | 'West'> = {
  ISB: 'North', PEW: 'North', RWP: 'North', GIL: 'North', KDU: 'North', ISU: 'North', CHB: 'North', MFG: 'North', DSK: 'North',
  LHE: 'Central', SKT: 'Central', LYP: 'Central', MUX: 'Central', BHV: 'Central', RYK: 'Central', DBA: 'Central',
  KHI: 'South', HDD: 'South', SKZ: 'South', BDN: 'South', WNS: 'South', O99: 'South', JAG: 'South',
  UET: 'West', GWD: 'West', PBN: 'West', PJG: 'West', PAS: 'West', KDD: 'West', ZGZ: 'West',
};

function getStationAdmin(code: string): 'Central' | 'North' | 'South' | 'East' | 'West' {
  if (STATION_ADMIN_MAP[code]) return STATION_ADMIN_MAP[code];
  const charCode = code.charCodeAt(0) || 0;
  if (charCode % 5 === 0) return 'East';
  if (charCode % 4 === 0) return 'West';
  if (charCode % 3 === 0) return 'South';
  if (charCode % 2 === 0) return 'Central';
  return 'North';
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId') || 'ALL';
    const itemId = searchParams.get('itemId') || 'ALL';
    const categoryId = searchParams.get('categoryId') || 'ALL';
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    // Default Date Range: current calendar/fiscal year
    const now = new Date();
    const defaultStartDate = new Date(now.getFullYear(), 0, 1); // Jan 1st of current year
    const defaultEndDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);

    const startDate = startDateParam ? new Date(`${startDateParam}T00:00:00.000Z`) : defaultStartDate;
    const endDate = endDateParam ? new Date(`${endDateParam}T23:59:59.999Z`) : defaultEndDate;

    // Filter stations
    const stationWhere: any = { isActive: true };
    if (stationId !== 'ALL') {
      stationWhere.id = stationId;
    }
    // If user is station role, restrict to user's assigned station
    if (['STORE_CLERK', 'STORE_OFFICER', 'CSO'].includes(user.role) && user.stationId) {
      stationWhere.id = user.stationId;
    }

    const stations = await prisma.station.findMany({
      where: stationWhere,
      include: { manpower: true },
      orderBy: { name: 'asc' },
    });

    const stationIds = stations.map((s) => s.id);

    // Filter kit items
    const itemWhere: any = { isActive: true };
    if (itemId !== 'ALL') {
      itemWhere.id = itemId;
    }
    if (categoryId !== 'ALL') {
      itemWhere.categoryId = categoryId;
    }

    const kitItems = await prisma.kitItem.findMany({
      where: itemWhere,
      include: {
        category: true,
        sizes: true,
        centralStock: true,
      },
      orderBy: { itemCode: 'asc' },
    });

    const itemIds = kitItems.map((i) => i.id);

    // Fetch Demands in period
    const demands = await prisma.stationDemand.findMany({
      where: {
        stationId: { in: stationIds },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        station: true,
        items: {
          where: { itemId: { in: itemIds } },
          include: { item: true, size: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Fetch Distributions in period
    const distributions = await prisma.inventoryDistribution.findMany({
      where: {
        stationId: { in: stationIds },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: { in: ['APPROVED', 'ISSUED'] },
      },
      include: {
        station: true,
        items: {
          where: { itemId: { in: itemIds } },
          include: { item: true, size: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Grouping & Aggregating: Station x KitItem Matrix
    // Map key: `${stationId}_${itemId}`
    const summaryMap = new Map<string, {
      stationId: string;
      stationCode: string;
      stationName: string;
      administration: string;
      stationManpower: number;
      itemId: string;
      itemCode: string;
      itemName: string;
      categoryName: string;
      unitOfIssue: string;
      scaleOfIssue: number;
      lifeCycleYears: number;
      entitlement: number;
      demandedQty: number;
      approvedQty: number;
      dispatchedQty: number;
      deficiencyQty: number;
      fulfillmentRate: number;
      status: string;
      lastTransactionDate: string | null;
      demandReferences: string[];
      dispatchReferences: string[];
    }>();

    // Initialize matrix for selected stations & items
    for (const st of stations) {
      const manpower = st.manpower?.totalHeld || 0;
      const admin = getStationAdmin(st.code);

      for (const item of kitItems) {
        const key = `${st.id}_${item.id}`;
        const scale = Number(item.scaleOfIssue) || 1.0;
        const entitlement = Math.round(scale * manpower);

        summaryMap.set(key, {
          stationId: st.id,
          stationCode: st.code,
          stationName: st.name,
          administration: admin,
          stationManpower: manpower,
          itemId: item.id,
          itemCode: item.itemCode,
          itemName: item.name,
          categoryName: item.category?.name || 'General',
          unitOfIssue: item.unitOfIssue,
          scaleOfIssue: scale,
          lifeCycleYears: item.lifeCycleYears || 1,
          entitlement,
          demandedQty: 0,
          approvedQty: 0,
          dispatchedQty: 0,
          deficiencyQty: 0,
          fulfillmentRate: 0,
          status: 'NO_DEMAND',
          lastTransactionDate: null,
          demandReferences: [],
          dispatchReferences: [],
        });
      }
    }

    // Populate Demands into Summary
    for (const d of demands) {
      for (const di of d.items) {
        const key = `${d.stationId}_${di.itemId}`;
        const existing = summaryMap.get(key);
        if (existing) {
          existing.demandedQty += di.demandedQuantity || 0;
          existing.approvedQty += di.approvedQuantity ?? di.demandedQuantity;
          if (!existing.demandReferences.includes(d.demandNumber)) {
            existing.demandReferences.push(d.demandNumber);
          }
          const dDate = d.createdAt.toISOString();
          if (!existing.lastTransactionDate || dDate > existing.lastTransactionDate) {
            existing.lastTransactionDate = dDate;
          }
        }
      }
    }

    // Populate Distributions into Summary
    for (const dist of distributions) {
      for (const dItem of dist.items) {
        const key = `${dist.stationId}_${dItem.itemId}`;
        const existing = summaryMap.get(key);
        if (existing) {
          existing.dispatchedQty += dItem.issuedQty || 0;
          if (!existing.dispatchReferences.includes(dist.dispatchNumber)) {
            existing.dispatchReferences.push(dist.dispatchNumber);
          }
          const distDate = dist.createdAt.toISOString();
          if (!existing.lastTransactionDate || distDate > existing.lastTransactionDate) {
            existing.lastTransactionDate = distDate;
          }
        }
      }
    }

    // Compute Status, Deficiency, and Final Row Metrics
    const allRows = Array.from(summaryMap.values()).map((row) => {
      const deficiency = Math.max(0, row.demandedQty - row.dispatchedQty);
      const fulfillmentRate =
        row.demandedQty > 0
          ? Math.min(100, Math.round((row.dispatchedQty / row.demandedQty) * 100))
          : row.dispatchedQty > 0
          ? 100
          : 0;

      let status = 'NO_DEMAND';
      if (row.demandedQty > 0) {
        if (row.dispatchedQty >= row.demandedQty) {
          status = 'FULLY_FULFILLED';
        } else if (row.dispatchedQty > 0) {
          status = 'PARTIALLY_FULFILLED';
        } else {
          status = 'DEFICIENT_PENDING';
        }
      } else if (row.dispatchedQty > 0) {
        status = 'DIRECT_SUPPLY';
      }

      return {
        ...row,
        deficiencyQty: deficiency,
        fulfillmentRate,
        status,
      };
    });

    // If specific item or station was selected, show all entries.
    // If viewing All Stations and All Items, filter out combinations that have zero demands and zero dispatches
    // unless the user requested explicit matrix
    const filteredRows = allRows.filter((r) => {
      if (stationId !== 'ALL' || itemId !== 'ALL') return true;
      return r.demandedQty > 0 || r.dispatchedQty > 0;
    });

    // Grand Totals KPI
    const totalDemanded = filteredRows.reduce((acc, r) => acc + r.demandedQty, 0);
    const totalApproved = filteredRows.reduce((acc, r) => acc + r.approvedQty, 0);
    const totalDispatched = filteredRows.reduce((acc, r) => acc + r.dispatchedQty, 0);
    const totalDeficiency = filteredRows.reduce((acc, r) => acc + r.deficiencyQty, 0);
    const overallFulfillmentRate =
      totalDemanded > 0 ? Math.min(100, Math.round((totalDispatched / totalDemanded) * 100)) : 100;

    // Report Metadata
    const randomHex = Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, '0');
    const reportRefCode = `ASF-SRSS-${now.getFullYear()}-${randomHex}`;

    const metadata = {
      reportRefCode,
      title: 'Station-Wise & Item-Wise Inventory Summary Report',
      authority: 'Procurement Branch Headquarters ASF, Karachi',
      organization: 'Airports Security Force (ASF)',
      generatedAt: now.toISOString(),
      generatedBy: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      },
      period: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      filters: {
        stationId,
        stationName:
          stationId === 'ALL'
            ? `All Stations (${stations.length} Stations)`
            : stations.find((s) => s.id === stationId)?.name || stationId,
        itemId,
        itemName:
          itemId === 'ALL'
            ? `All Kit Items (${kitItems.length} Items)`
            : kitItems.find((i) => i.id === itemId)?.name || itemId,
        categoryId,
      },
      kpis: {
        totalDemanded,
        totalApproved,
        totalDispatched,
        totalDeficiency,
        overallFulfillmentRate,
        recordCount: filteredRows.length,
        stationCount: stations.length,
        itemCount: kitItems.length,
      },
    };

    return NextResponse.json({
      success: true,
      metadata,
      rows: filteredRows,
      stations: stations.map((s) => ({ id: s.id, code: s.code, name: s.name })),
      kitItems: kitItems.map((i) => ({ id: i.id, itemCode: i.itemCode, name: i.name })),
    });
  } catch (error: any) {
    console.error('Reports Summary API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate report' }, { status: 500 });
  }
}
