import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BarChart, LineChart } from "react-native-chart-kit";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../services/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CHART_WIDTH = SCREEN_WIDTH - 48;

export default function DashboardScreen() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const dashboard = await api.getDashboard();
      setData(dashboard);
    } catch (e) {
      console.error("Failed to load dashboard:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00D4AA" />
        <Text style={styles.loadingText}>กำลังโหลด...</Text>
      </View>
    );
  }

  const isBehind = data?.is_behind_target;
  const weekDays = data?.weekly_data?.map((d) => {
    const date = new Date(d.date);
    return ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"][date.getDay()];
  }) || [];

  const chartConfig = {
    backgroundColor: "transparent",
    backgroundGradientFrom: "#1A1F2E",
    backgroundGradientTo: "#1A1F2E",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 212, 170, ${opacity})`,
    labelColor: () => "#8A9BB0",
    propsForDots: { r: "4", strokeWidth: "2", stroke: "#00D4AA" },
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0D1117" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00D4AA" />}
      >
        {/* Header */}
        <LinearGradient colors={["#0D1117", "#1A1F2E"]} style={styles.header}>
          <Text style={styles.headerTitle}>FinTrack</Text>
          <Text style={styles.headerDate}>
            {new Date().toLocaleDateString("th-TH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </Text>
        </LinearGradient>

        {/* RIDER MODE - Featured Card */}
        <LinearGradient
          colors={isBehind ? ["#FF4757", "#C0392B"] : ["#00D4AA", "#00B894"]}
          style={styles.riderCard}
        >
          <View style={styles.riderCardInner}>
            <Text style={styles.riderLabel}>
              {isBehind ? "⚠️ ต้องเร่งหาเงิน!" : "✅ ยอดเยี่ยม!"}
            </Text>
            <Text style={styles.riderAmount}>
              {(data?.required_today || 0).toLocaleString()}
            </Text>
            <Text style={styles.riderUnit}>บาท / วันนี้</Text>
            <View style={styles.riderStatusBar}>
              <Ionicons
                name={isBehind ? "warning" : "checkmark-circle"}
                size={16}
                color="rgba(255,255,255,0.8)"
              />
              <Text style={styles.riderStatusText}>
                {isBehind
                  ? `ยังขาดอีก ${(data?.remaining || 0).toLocaleString()} บาท`
                  : `เหลืออีก ${data?.days_left || 0} วัน`}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Today Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>สรุปวันนี้</Text>
          <View style={styles.summaryRow}>
            <StatCard
              label="รายรับ"
              value={data?.today_income || 0}
              color="#00D4AA"
              icon="arrow-up-circle"
            />
            <StatCard
              label="รายจ่าย"
              value={data?.today_expense || 0}
              color="#FF4757"
              icon="arrow-down-circle"
            />
            <StatCard
              label="คงเหลือ"
              value={data?.net_balance || 0}
              color={(data?.net_balance || 0) >= 0 ? "#FFA502" : "#FF4757"}
              icon="wallet"
            />
          </View>
        </View>

        {/* Target Status */}
        {data?.goal && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>เป้าหมาย</Text>
            <View style={styles.goalCard}>
              <View style={styles.goalRow}>
                <Text style={styles.goalLabel}>เป้าหมายรวม</Text>
                <Text style={styles.goalValue}>
                  {(data.goal.total_target || 0).toLocaleString()} บาท
                </Text>
              </View>
              <View style={styles.goalRow}>
                <Text style={styles.goalLabel}>ค่าใช้จ่ายต่อวัน</Text>
                <Text style={styles.goalValue}>
                  {(data.goal.daily_cost || 0).toLocaleString()} บาท
                </Text>
              </View>
              <View style={styles.goalRow}>
                <Text style={styles.goalLabel}>เหลืออีก</Text>
                <Text style={[styles.goalValue, { color: "#00D4AA" }]}>
                  {data?.days_left || 0} วัน
                </Text>
              </View>
              <View style={styles.goalDivider} />
              <View style={styles.goalRow}>
                <Text style={[styles.goalLabel, { fontWeight: "700" }]}>ต้องหาวันนี้</Text>
                <Text style={[styles.goalValue, { color: isBehind ? "#FF4757" : "#00D4AA", fontSize: 18 }]}>
                  {(data?.required_today || 0).toLocaleString()} บาท
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Weekly Bar Chart */}
        {data?.weekly_data && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>รายรับ vs รายจ่าย (7 วัน)</Text>
            <View style={styles.chartCard}>
              <BarChart
                data={{
                  labels: weekDays,
                  datasets: [
                    {
                      data: data.weekly_data.map((d) => d.income),
                      color: () => "#00D4AA",
                    },
                  ],
                }}
                width={CHART_WIDTH}
                height={200}
                chartConfig={chartConfig}
                style={styles.chart}
                showValuesOnTopOfBars
                fromZero
              />
            </View>
          </View>
        )}

        {/* Weekly Line Chart */}
        {data?.weekly_data && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>แนวโน้ม 7 วัน</Text>
            <View style={styles.chartCard}>
              <LineChart
                data={{
                  labels: weekDays,
                  datasets: [
                    {
                      data: data.weekly_data.map((d) => d.income || 0),
                      color: () => "#00D4AA",
                      strokeWidth: 2,
                    },
                    {
                      data: data.weekly_data.map((d) => d.expense || 0),
                      color: () => "#FF4757",
                      strokeWidth: 2,
                    },
                  ],
                  legend: ["รายรับ", "รายจ่าย"],
                }}
                width={CHART_WIDTH}
                height={200}
                chartConfig={chartConfig}
                style={styles.chart}
                bezier
                fromZero
              />
            </View>
          </View>
        )}

        {/* Monthly Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>สรุปเดือนนี้</Text>
          <View style={styles.monthlyCard}>
            <View style={styles.monthlyRow}>
              <View style={[styles.monthlyIndicator, { backgroundColor: "#00D4AA" }]} />
              <Text style={styles.monthlyLabel}>รายรับรวม</Text>
              <Text style={[styles.monthlyValue, { color: "#00D4AA" }]}>
                +{(data?.monthly_summary?.income || 0).toLocaleString()} บาท
              </Text>
            </View>
            <View style={styles.monthlyRow}>
              <View style={[styles.monthlyIndicator, { backgroundColor: "#FF4757" }]} />
              <Text style={styles.monthlyLabel}>รายจ่ายรวม</Text>
              <Text style={[styles.monthlyValue, { color: "#FF4757" }]}>
                -{(data?.monthly_summary?.expense || 0).toLocaleString()} บาท
              </Text>
            </View>
            <View style={styles.monthlyDivider} />
            <View style={styles.monthlyRow}>
              <View style={[styles.monthlyIndicator, { backgroundColor: "#FFA502" }]} />
              <Text style={[styles.monthlyLabel, { fontWeight: "700" }]}>กำไร/ขาดทุน</Text>
              <Text
                style={[
                  styles.monthlyValue,
                  {
                    color: (data?.monthly_summary?.profit || 0) >= 0 ? "#00D4AA" : "#FF4757",
                    fontSize: 18,
                  },
                ]}
              >
                {(data?.monthly_summary?.profit || 0) >= 0 ? "+" : ""}
                {(data?.monthly_summary?.profit || 0).toLocaleString()} บาท
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

function StatCard({ label, value, color, icon }) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={20} color={color} style={{ marginBottom: 8 }} />
      <Text style={[styles.statValue, { color }]}>{value.toLocaleString()}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0D1117" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0D1117" },
  loadingText: { color: "#8A9BB0", marginTop: 12, fontSize: 16 },
  header: { paddingTop: 56, paddingBottom: 20, paddingHorizontal: 24 },
  headerTitle: { fontSize: 28, fontWeight: "800", color: "#FFFFFF", letterSpacing: -0.5 },
  headerDate: { fontSize: 14, color: "#8A9BB0", marginTop: 4 },

  riderCard: { marginHorizontal: 24, borderRadius: 20, marginBottom: 8, overflow: "hidden" },
  riderCardInner: { padding: 28, alignItems: "center" },
  riderLabel: { fontSize: 16, fontWeight: "600", color: "rgba(255,255,255,0.9)", marginBottom: 8 },
  riderAmount: { fontSize: 56, fontWeight: "900", color: "#FFFFFF", letterSpacing: -2 },
  riderUnit: { fontSize: 18, color: "rgba(255,255,255,0.8)", marginTop: -4, marginBottom: 16 },
  riderStatusBar: { flexDirection: "row", alignItems: "center", gap: 6 },
  riderStatusText: { fontSize: 14, color: "rgba(255,255,255,0.8)" },

  section: { paddingHorizontal: 24, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#FFFFFF", marginBottom: 12 },

  summaryRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1, backgroundColor: "#1A1F2E", borderRadius: 16, padding: 16,
    alignItems: "center", borderWidth: 1, borderColor: "#252D3D",
  },
  statValue: { fontSize: 18, fontWeight: "800", letterSpacing: -0.5 },
  statLabel: { fontSize: 12, color: "#8A9BB0", marginTop: 4 },

  goalCard: {
    backgroundColor: "#1A1F2E", borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: "#252D3D",
  },
  goalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  goalLabel: { fontSize: 15, color: "#8A9BB0" },
  goalValue: { fontSize: 15, color: "#FFFFFF", fontWeight: "600" },
  goalDivider: { height: 1, backgroundColor: "#252D3D", marginVertical: 8 },

  chartCard: { backgroundColor: "#1A1F2E", borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: "#252D3D" },
  chart: { borderRadius: 16, marginLeft: -8 },

  monthlyCard: {
    backgroundColor: "#1A1F2E", borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: "#252D3D",
  },
  monthlyRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  monthlyIndicator: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  monthlyLabel: { flex: 1, fontSize: 15, color: "#8A9BB0" },
  monthlyValue: { fontSize: 15, fontWeight: "700" },
  monthlyDivider: { height: 1, backgroundColor: "#252D3D", marginVertical: 6, marginBottom: 14 },
});
