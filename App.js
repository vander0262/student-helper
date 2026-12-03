import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  Keyboard,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import DateTimePicker from '@react-native-community/datetimepicker';

const STORAGE_KEY = '@student_tasks';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const loadTasks = async () => {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      if (json) setTasks(JSON.parse(json));
    } catch (e) {
      console.error(e);
    }
  };

  const saveTasks = async (newTasks) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newTasks));
    } catch (e) {
      console.error(e);
    }
  };

  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const addTask = () => {
    setError('');
    setSuccess('');
    if (!title.trim()) {
      setError('Пожалуйста, укажите название задачи');
      return;
    }
    const newTask = {
      id: Date.now().toString(),
      title: title.trim(),
      subject: subject.trim() || 'Без предмета',
      dueDate: dueDate ? formatDate(dueDate) : null,
      done: false,
      created: new Date().toISOString(),
    };
    setTasks([newTask, ...tasks]);
    setTitle('');
    setSubject('');
    setDueDate(null);
    setShowDatePicker(false);
    setSuccess('Задача успешно добавлена');
    setTimeout(() => setSuccess(''), 2000);
    Keyboard.dismiss();
  };

  const toggleTask = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const isNext7Days = (due) => {
    if (!due) return false;
    const dueDate = new Date(due);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekLater = new Date(today);
    weekLater.setDate(weekLater.getDate() + 7);
    return dueDate >= today && dueDate <= weekLater;
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'active') return !t.done;
    if (filter === 'done') return t.done;
    if (filter === 'next7') return isNext7Days(t.dueDate);
    return true;
  });

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      setDueDate(selectedDate);
    }
  };

  const renderItem = ({ item }) => (
    <View style={[styles.task, item.done && styles.taskDone]}>
      <View style={[styles.taskDot, item.done && styles.taskDotDone]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.taskTitle, item.done && styles.doneText]}>{item.title}</Text>
        <Text style={styles.taskMeta}>
          {item.subject}{item.dueDate ? `  ·  ${item.dueDate}` : ''}
        </Text>
      </View>
      <TouchableOpacity onPress={() => toggleTask(item.id)} style={styles.actionBtn}>
        <Text style={styles.actionText}>{item.done ? '✓' : '○'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => deleteTask(item.id)} style={styles.actionBtn}>
        <Text style={[styles.actionText, { color: '#f87171' }]}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ExpoStatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Помощник студента</Text>
              <Text style={styles.headerSub}>Организуйте свои учебные задачи</Text>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 30 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.form}>
                <TextInput
                  style={styles.input}
                  placeholder="Название задачи *"
                  placeholderTextColor="#6b7280"
                  value={title}
                  onChangeText={setTitle}
                  keyboardAppearance="dark"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Предмет"
                  placeholderTextColor="#6b7280"
                  value={subject}
                  onChangeText={setSubject}
                  keyboardAppearance="dark"
                />
                <TouchableOpacity
                  style={[styles.dateButton, dueDate && styles.dateButtonSelected]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={[styles.dateButtonText, dueDate && styles.dateButtonTextSelected]}>
                    {dueDate ? formatDate(dueDate) : 'Выбрать дату'}
                  </Text>
                  <Text style={styles.dateIcon}>📅</Text>
                </TouchableOpacity>

                {showDatePicker && (
                  <DateTimePicker
                    value={dueDate || new Date()}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                    minimumDate={new Date()}
                    themeVariant="dark"
                    accentColor="#a78bfa"
                  />
                )}

                {error ? <Text style={styles.error}>{error}</Text> : null}
                {success ? <Text style={styles.success}>{success}</Text> : null}

                <TouchableOpacity style={styles.addBtn} onPress={addTask}>
                  <Text style={styles.addBtnText}>Добавить задачу</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.filters}>
                {[
                  { key: 'all', label: 'Все' },
                  { key: 'active', label: 'Активные' },
                  { key: 'done', label: 'Готово' },
                  { key: 'next7', label: '7 дней' },
                ].map(f => (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.filterBtn, filter === f.key && styles.filterActive]}
                    onPress={() => setFilter(f.key)}
                  >
                    <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {filteredTasks.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyIcon}>📋</Text>
                  <Text style={styles.empty}>Список задач пуст</Text>
                  <Text style={styles.emptySub}>Добавьте первую задачу выше</Text>
                </View>
              ) : (
                <FlatList
                  data={filteredTasks}
                  keyExtractor={item => item.id}
                  renderItem={renderItem}
                  contentContainerStyle={styles.list}
                  scrollEnabled={false}
                  keyboardShouldPersistTaps="handled"
                />
              )}
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#0f0f0f',
    borderBottomWidth: 1,
    borderBottomColor: '#1f1f1f',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerSub: {
    fontSize: 14,
    color: '#a78bfa',
    marginTop: 4,
  },
  form: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  input: {
    backgroundColor: '#111111',
    color: '#ffffff',
    padding: 15,
    borderRadius: 14,
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  dateButton: {
    backgroundColor: '#111111',
    padding: 15,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateButtonSelected: {
    backgroundColor: '#2a2a2a',
    borderColor: '#7c3aed',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#6b7280',
  },
  dateButtonTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  dateIcon: {
    fontSize: 18,
  },
  addBtn: {
    backgroundColor: '#7c3aed',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  addBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  error: {
    color: '#f87171',
    marginBottom: 10,
    fontSize: 14,
  },
  success: {
    color: '#4ade80',
    marginBottom: 10,
    fontSize: 14,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  filterActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  filterText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  task: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  taskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4b5563',
    marginRight: 12,
  },
  taskDotDone: {
    backgroundColor: '#7c3aed',
  },
  taskDone: {
    opacity: 0.65,
  },
  taskTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  doneText: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  taskMeta: {
    color: '#9ca3af',
    fontSize: 13,
    marginTop: 4,
  },
  actionBtn: {
    padding: 8,
  },
  actionText: {
    fontSize: 20,
    color: '#a78bfa',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 50,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  empty: {
    color: '#d1d5db',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySub: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 6,
    textAlign: 'center',
  },
});
