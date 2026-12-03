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
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import DateTimePicker from '@react-native-community/datetimepicker';

const STORAGE_KEY = '@student_tasks';

const parseLocalDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return null;
  const [year, month, day] = parts;
  if (!year || !month || !day || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  parsed.setHours(0, 0, 0, 0);
  return parsed;
};

const formatDate = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatCreatedAt = (isoStr) => {
  if (!isoStr) return 'Не указано';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return 'Не указано';
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const loadTasks = async () => {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      if (json) {
        const parsed = JSON.parse(json);
        if (Array.isArray(parsed)) {
          setTasks(parsed);
        }
      }
    } catch (e) {
      console.error(e);
      setError('Не удалось загрузить сохранённые задачи');
    }
  };

  const saveTasks = async (newTasks) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newTasks));
    } catch (e) {
      console.error(e);
      setError('Не удалось сохранить задачи локально');
    }
  };

  const addTask = () => {
    setError('');
    setSuccess('');

    if (!title.trim()) {
      setError('Пожалуйста, укажите название задачи');
      return;
    }

    let formattedDueDate = null;
    if (dueDate) {
      const checkedDate = dueDate instanceof Date ? new Date(dueDate.getTime()) : new Date(dueDate);
      if (Number.isNaN(checkedDate.getTime())) {
        setError('Указана некорректная дата выполнения');
        return;
      }
      checkedDate.setHours(0, 0, 0, 0);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (checkedDate < today) {
        setError('Срок выполнения не может быть раньше сегодняшнего дня');
        return;
      }
      formattedDueDate = formatDate(checkedDate);
    }

    const newTask = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      subject: subject.trim() || 'Без предмета',
      dueDate: formattedDueDate,
      done: false,
      created: new Date().toISOString(),
    };

    setTasks((prev) => [newTask, ...prev]);
    setTitle('');
    setSubject('');
    setDueDate(null);
    setShowDatePicker(false);
    setSuccess('Задача успешно добавлена');
    setTimeout(() => setSuccess(''), 2000);
    Keyboard.dismiss();
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (selectedTaskId === id) {
      setSelectedTaskId(null);
    }
  };

  const isNext7Days = (due) => {
    const targetDate = parseLocalDate(due);
    if (!targetDate) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekLater = new Date(today);
    weekLater.setDate(weekLater.getDate() + 7);
    weekLater.setHours(23, 59, 59, 999);

    return targetDate >= today && targetDate <= weekLater;
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.done;
    if (filter === 'done') return t.done;
    if (filter === 'next7') return isNext7Days(t.dueDate);
    return true;
  });

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      setError('');
      setDueDate(selectedDate);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => setSelectedTaskId(item.id)}
      style={[styles.task, item.done && styles.taskDone]}
    >
      <View style={[styles.taskDot, item.done && styles.taskDotDone]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.taskTitle, item.done && styles.doneText]}>
          {item.title}
        </Text>
        <Text style={styles.taskMeta}>
          {item.subject}
          {item.dueDate ? `  ·  ${item.dueDate}` : '  ·  Без срока'}
          {`  ·  ${item.done ? 'Выполнена' : 'Не выполнена'}`}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => toggleTask(item.id)}
        style={styles.actionBtn}
        accessibilityLabel="Переключить статус задачи"
      >
        <Text style={styles.actionText}>{item.done ? '✓' : '○'}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => deleteTask(item.id)}
        style={styles.actionBtn}
        accessibilityLabel="Удалить задачу"
      >
        <Text style={[styles.actionText, { color: '#f87171' }]}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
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
                  onChangeText={(text) => {
                    setTitle(text);
                    if (error) setError('');
                  }}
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
                  <Text
                    style={[
                      styles.dateButtonText,
                      dueDate && styles.dateButtonTextSelected,
                    ]}
                  >
                    {dueDate ? formatDate(dueDate) : 'Выбрать дату'}
                  </Text>
                  <Text style={styles.dateIcon}>📅</Text>
                </TouchableOpacity>

                {dueDate && (
                  <TouchableOpacity
                    onPress={() => setDueDate(null)}
                    style={styles.clearDateBtn}
                  >
                    <Text style={styles.clearDateText}>Сбросить дату</Text>
                  </TouchableOpacity>
                )}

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
                ].map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.filterBtn, filter === f.key && styles.filterActive]}
                    onPress={() => setFilter(f.key)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        filter === f.key && styles.filterTextActive,
                      ]}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {filteredTasks.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyIcon}>📋</Text>
                  <Text style={styles.empty}>Список задач пуст</Text>
                  <Text style={styles.emptySub}>
                    {filter === 'all'
                      ? 'Добавьте первую задачу выше'
                      : 'По выбранному фильтру задач пока нет'}
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={filteredTasks}
                  keyExtractor={(item) => item.id}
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

      <Modal
        visible={Boolean(selectedTask)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedTaskId(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Подробности задачи</Text>
            {selectedTask && (
              <>
                <Text style={styles.detailLabel}>Название</Text>
                <Text style={styles.detailValue}>{selectedTask.title}</Text>

                <Text style={styles.detailLabel}>Предмет</Text>
                <Text style={styles.detailValue}>{selectedTask.subject}</Text>

                <Text style={styles.detailLabel}>Срок выполнения</Text>
                <Text style={styles.detailValue}>
                  {selectedTask.dueDate || 'Не задан'}
                </Text>

                <Text style={styles.detailLabel}>Статус</Text>
                <Text style={styles.detailValue}>
                  {selectedTask.done ? 'Выполнена' : 'Не выполнена'}
                </Text>

                <Text style={styles.detailLabel}>Создана</Text>
                <Text style={styles.detailValue}>
                  {formatCreatedAt(selectedTask.created)}
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={() => toggleTask(selectedTask.id)}
                  >
                    <Text style={styles.modalBtnText}>
                      {selectedTask.done
                        ? 'Отметить как не выполненную'
                        : 'Отметить выполненной'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalDeleteBtn}
                    onPress={() => deleteTask(selectedTask.id)}
                  >
                    <Text style={styles.modalBtnText}>Удалить задачу</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setSelectedTaskId(null)}
                  >
                    <Text style={styles.modalCloseText}>Закрыть</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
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
    marginBottom: 8,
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
  clearDateBtn: {
    alignSelf: 'flex-end',
    marginBottom: 8,
    paddingVertical: 2,
  },
  clearDateText: {
    color: '#a78bfa',
    fontSize: 13,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 14,
  },
  detailLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 8,
  },
  detailValue: {
    fontSize: 15,
    color: '#ffffff',
    marginTop: 2,
  },
  modalActions: {
    marginTop: 18,
    gap: 10,
  },
  modalPrimaryBtn: {
    backgroundColor: '#7c3aed',
    padding: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalDeleteBtn: {
    backgroundColor: '#991b1b',
    padding: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseBtn: {
    backgroundColor: '#2a2a2a',
    padding: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  modalCloseText: {
    color: '#d1d5db',
    fontWeight: '500',
    fontSize: 14,
  },
});
