import React, { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, StatusBar, KeyboardAvoidingView, Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../services/api";

const INCOME_CATEGORIES = ["ขนส่ง", "Freelance", "เงินเดือน", "ค้าขาย", "อื่นๆ"];
const EXPENSE_CATEGORIES = ["อาหาร", "เชื้อเพลิง", "โทรศัพท์", "ที่พัก", "อุปกรณ์", "อื่นๆ"];

export default function AddTransactionScreen() {
  const [type, setType] = useState("income");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSubmit = async () => {
    if (!amount || !category) {
      Alert.alert("ข้อผิดพลาด", "กรุณากรอกจำนวนเงินและหมวดหมู่");
      return;
    }
    setLoading(true);
    try {
      await api.createTransaction({ type, amount: parseFloat(amount), category, note });
      Alert.alert("สำเร็จ!", "บันทึกรายการแล้ว", [
        { text: "OK", onPress: () => { setAmount(""); setNote(""); setCategory(""); } },
      ]);
    } catch (e) {
      Alert.alert("ผิดพลาด", "ไม่สามารถบันทึกได้");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#0D1117", "#1A1F2E"]} style={styles.header}>
          <Text style={styles.headerTitle}>เพิ่มรายการ</Text>
        </LinearGradient>

        {/* Type Toggle */}
        <View style={styles.section}>
          <View style={styles.toggle}>
            <TouchableOpacity
              style={[styles.toggleBtn, type === "income" && styles.toggleActive]}
              onPress={() => { setType("income"); setCategory(""); }}
            >
              <Ionicons name="arrow-up-circle" size={18} color={type === "income" ? "#0D1117" : "#8A9BB0"} />
              <Text style={[styles.toggleText, type === "income" && styles.toggleTextActive]}>รายรับ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, type === "expense" && styles.toggleExpense]}
              onPress={() => { setType("expense"); setCategory(""); }}
            >
              <Ionicons name="arrow-down-circle" size={18} color={type === "expense" ? "#fff" : "#8A9BB0"} />
              <Text style={[styles.toggleText, type === "expense" && styles.toggleTextActive]}>รายจ่าย</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Amount */}
        <View style={styles.section}>
          <Text style={styles.label}>จำนวนเงิน (บาท)</Text>
          <View style={styles.amountContainer}>
            <Text style={styles.currency}>฿</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#3A4558"
            />
          </View>
        </View>

        {/* Category */}
        <View style={styles.section}>
          <Text style={styles.label}>หมวดหมู่</Text>
          <View style={styles.categoryGrid}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryBtn, category === cat && styles.categoryBtnActive]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[styles.categoryText, category === cat && styles.categoryTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Note */}
        <View style={styles.section}>
          <Text style={styles.label}>หมายเหตุ (ไม่บังคับ)</Text>
          <TextInput
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            placeholder="เช่น ค่าข้าวเที่ยง"
            placeholderTextColor="#3A4558"
            multiline
          />
        </View>

        {/* Submit */}
        <View style={styles.section}>
          <TouchableOpacity onPress={handleSubmit} disabled={loading}>
            <LinearGradient
              colors={type === "income" ? ["#00D4AA", "#00B894"] : ["#FF4757", "#C0392B"]}
              style={styles.submitBtn}
            >
              <Ionicons name={loading ? "hourglass" : "checkmark-circle"} size={22} color="#fff" />
              <Text style={styles.submitText}>{loading ? "กำลังบันทึก..." : "บันทึกรายการ"}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0D1117" },
  header: { paddingTop: 56, paddingBottom: 20, paddingHorizontal: 24 },
  headerTitle: { fontSize: 28, fontWeight: "800", color: "#FFFFFF" },
  section: { paddingHorizontal: 24, marginTop: 20 },
  label: { fontSize: 14, color: "#8A9BB0", marginBottom: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 1 },
  toggle: { flexDirection: "row", backgroundColor: "#1A1F2E", borderRadius: 14, padding: 4, borderWidth: 1, borderColor: "#252D3D" },
  toggleBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 10, gap: 6 },
  toggleActive: { backgroundColor: "#00D4AA" },
  toggleExpense: { backgroundColor: "#FF4757" },
  toggleText: { fontSize: 16, color: "#8A9BB0", fontWeight: "600" },
  toggleTextActive: { color: "#0D1117" },
  amountContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#1A1F2E", borderRadius: 16, paddingHorizontal: 20, borderWidth: 1, borderColor: "#252D3D" },
  currency: { fontSize: 28, color: "#8A9BB0", marginRight: 8 },
  amountInput: { flex: 1, fontSize: 36, fontWeight: "800", color: "#FFFFFF", paddingVertical: 16 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  categoryBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: "#1A1F2E", borderWidth: 1, borderColor: "#252D3D" },
  categoryBtnActive: { backgroundColor: "#00D4AA", borderColor: "#00D4AA" },
  categoryText: { color: "#8A9BB0", fontWeight: "600" },
  categoryTextActive: { color: "#0D1117" },
  noteInput: { backgroundColor: "#1A1F2E", borderRadius: 16, padding: 16, color: "#FFFFFF", borderWidth: 1, borderColor: "#252D3D", fontSize: 16, minHeight: 80 },
  submitBtn: { borderRadius: 16, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  submitText: { fontSize: 18, fontWeight: "700", color: "#FFFFFF" },
});
