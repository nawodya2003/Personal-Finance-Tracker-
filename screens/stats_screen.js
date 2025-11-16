import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { auth, db } from '../firebase.config';

export default function StatsScreen() {
  const [categories, setCategories] = useState({});
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [monthlyData, setMonthlyData] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = () => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const q = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const categoryData = {};
        const monthlyExpenses = {};
        let income = 0;
        let expenses = 0;

        // Initialize last 6 months
        const currentDate = new Date();
        for (let i = 5; i >= 0; i--) {
          const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
          const monthKey = date.toLocaleDateString('en-US', { month: 'short' });
          monthlyExpenses[monthKey] = 0;
        }

        snapshot.forEach((doc) => {
          const data = doc.data();
          const category = data.category;
          
          if (data.type === 'income') {
            income += data.amount;
          } else {
            expenses += data.amount;
            
            // Aggregate by category
            if (categoryData[category]) {
              categoryData[category] += data.amount;
            } else {
              categoryData[category] = data.amount;
            }

            // Aggregate by month
            const date = new Date(data.date);
            const monthKey = date.toLocaleDateString('en-US', { month: 'short' });
            if (monthlyExpenses[monthKey] !== undefined) {
              monthlyExpenses[monthKey] += data.amount;
            }
          }
        });

        setCategories(categoryData);
        setTotalIncome(income);
        setTotalExpenses(expenses);
        setMonthlyData(Object.entries(monthlyExpenses).map(([month, amount]) => ({ month, amount })));
        setRefreshing(false);
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error loading stats:", error);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  const getCategoryPercentage = (amount) => {
    return totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(1) : 0;
  };

  const categoryColors = {
    'Food': '#EF4444',
    'Transport': '#3B82F6',
    'Shopping': '#8B5CF6',
    'Bills': '#F59E0B',
    'Entertainment': '#EC4899',
    'Health': '#10B981',
    'Education': '#6366F1',
    'Salary': '#16A34A',
    'Other': '#6B7280',
  };

  const netSavings = totalIncome - totalExpenses;
  const maxMonthly = Math.max(...monthlyData.map(d => d.amount), 1);

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Statistics</Text>
        <Text style={styles.headerSubtitle}>Your financial overview</Text>
      </View>

      {/* Financial Overview Card */}
      <View style={styles.section}>
        <View style={styles.overviewCard}>
          <Text style={styles.overviewLabel}>Net Savings</Text>
          <Text style={[
            styles.overviewAmount,
            { color: netSavings >= 0 ? '#16A34A' : '#DC2626' }
          ]}>
            Rs. {netSavings.toLocaleString('en-US')}
          </Text>
          <Text style={styles.overviewSubtext}>This period</Text>

          <View style={styles.overviewStats}>
            <View style={styles.overviewStatItem}>
              <View style={styles.statIconContainer}>
                <Text style={styles.statIcon}>↓</Text>
              </View>
              <View>
                <Text style={styles.statLabel}>Income</Text>
                <Text style={styles.statValue}>Rs. {totalIncome.toLocaleString('en-US')}</Text>
              </View>
            </View>
            <View style={styles.overviewStatItem}>
              <View style={[styles.statIconContainer, styles.expenseIcon]}>
                <Text style={styles.statIcon}>↑</Text>
              </View>
              <View>
                <Text style={styles.statLabel}>Expenses</Text>
                <Text style={styles.statValue}>Rs. {totalExpenses.toLocaleString('en-US')}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Monthly Trend Chart */}
      {monthlyData.length > 0 && monthlyData.some(d => d.amount > 0) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Monthly Spending Trend</Text>
          <View style={styles.card}>
            <View style={styles.chartContainer}>
              {monthlyData.map((item, index) => (
                <View key={index} style={styles.chartBar}>
                  <View style={styles.barContainer}>
                    <View 
                      style={[
                        styles.bar,
                        { 
                          height: `${(item.amount / maxMonthly) * 100}%`,
                          backgroundColor: '#D97706'
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.chartLabel}>{item.month}</Text>
                  <Text style={styles.chartValue}>
                    {item.amount > 0 ? (item.amount / 1000).toFixed(0) + 'k' : '0'}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Category Breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Spending by Category</Text>
        
        {Object.keys(categories).length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyText}>No expense data available</Text>
            <Text style={styles.emptySubtext}>Start adding transactions to see statistics</Text>
          </View>
        ) : (
          <View style={styles.card}>
            {Object.entries(categories)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([category, amount], index, array) => (
                <View 
                  key={category} 
                  style={[
                    styles.categoryItem,
                    index === array.length - 1 && styles.noBorder
                  ]}
                >
                  <View style={styles.categoryLeft}>
                    <View 
                      style={[
                        styles.categoryDot, 
                        { backgroundColor: categoryColors[category] || '#6B7280' }
                      ]} 
                    />
                    <Text style={styles.categoryName}>{category}</Text>
                  </View>
                  <View style={styles.categoryRight}>
                    <Text style={styles.categoryAmount}>Rs. {amount.toLocaleString('en-US')}</Text>
                    <View style={styles.progressBarContainer}>
                      <View 
                        style={[
                          styles.progressBar,
                          { 
                            width: `${getCategoryPercentage(amount)}%`,
                            backgroundColor: categoryColors[category] || '#6B7280'
                          }
                        ]} 
                      />
                    </View>
                  </View>
                </View>
              ))}
          </View>
        )}
      </View>

      {/* Category Distribution Chart */}
      {Object.keys(categories).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Category Distribution</Text>
          <View style={styles.card}>
            {Object.entries(categories)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([category, amount]) => {
                const percentage = getCategoryPercentage(amount);
                return (
                  <View key={category} style={styles.barItem}>
                    <View style={styles.barHeader}>
                      <View style={styles.barLabelContainer}>
                        <View 
                          style={[
                            styles.barDot,
                            { backgroundColor: categoryColors[category] || '#6B7280' }
                          ]} 
                        />
                        <Text style={styles.barLabel}>{category}</Text>
                      </View>
                      <Text style={styles.barValue}>{percentage}%</Text>
                    </View>
                    <View style={styles.barBackground}>
                      <View 
                        style={[
                          styles.barFill,
                          { 
                            width: `${percentage}%`,
                            backgroundColor: categoryColors[category] || '#6B7280'
                          }
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
          </View>
        </View>
      )}

      {/* Summary Stats */}
      <View style={styles.section}>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryIcon}>💰</Text>
            <Text style={styles.summaryValue}>
              {Object.keys(categories).length}
            </Text>
            <Text style={styles.summaryLabel}>Categories</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryIcon}>📊</Text>
            <Text style={styles.summaryValue}>
              {totalExpenses > 0 ? (totalExpenses / Object.keys(categories).length).toFixed(0) : '0'}
            </Text>
            <Text style={styles.summaryLabel}>Avg per Category</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryIcon}>📈</Text>
            <Text style={styles.summaryValue}>
              {totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(0) : '0'}%
            </Text>
            <Text style={styles.summaryLabel}>Savings Rate</Text>
          </View>
        </View>
      </View>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  overviewCard: {
    backgroundColor: '#D97706',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  overviewLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
  },
  overviewAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  overviewSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 20,
  },
  overviewStats: {
    flexDirection: 'row',
    gap: 12,
  },
  overviewStatItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 12,
    borderRadius: 8,
  },
  statIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#16A34A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  expenseIcon: {
    backgroundColor: '#DC2626',
  },
  statIcon: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 150,
    paddingTop: 10,
  },
  chartBar: {
    flex: 1,
    alignItems: 'center',
  },
  barContainer: {
    flex: 1,
    width: '70%',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 4,
  },
  chartLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
  },
  chartValue: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  categoryRight: {
    alignItems: 'flex-end',
    flex: 1,
  },
  categoryAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  progressBarContainer: {
    width: '100%',
    height: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  barItem: {
    marginBottom: 16,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  barLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  barLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  barValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  barBackground: {
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  summaryIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'center',
  },
  noBorder: {
    borderBottomWidth: 0,
  },
});