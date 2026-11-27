/**
 * Plain-JS Data Structures & Algorithms (No external DSA libraries)
 * Written cleanly with comments for CSE256 viva explanations.
 */

// ─── 1. Circular (Ring) Buffer ────────────────────────────────────────────────
export class RingBuffer {
  constructor(capacity = 16) {
    this.capacity = capacity;
    this.data = new Array(capacity).fill(null);
    this.head = 0; // next write index
    this.size = 0;
  }

  push(item) {
    this.data[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size += 1;
  }

  toArray() {
    const out = [];
    const start = (this.head - this.size + this.capacity) % this.capacity;
    for (let i = 0; i < this.size; i++) {
      out.push(this.data[(start + i) % this.capacity]);
    }
    return out;
  }
}

// ─── 2. Doubly Linked List ────────────────────────────────────────────────────
export class DoublyLinkedList {
  constructor() {
    this.head = null;
    this.tail = null;
    this.length = 0;
  }

  append(value) {
    const node = { id: `n_${Math.random().toString(36).slice(2, 8)}`, value, prev: this.tail, next: null };
    if (!this.tail) {
      this.head = node;
      this.tail = node;
    } else {
      this.tail.next = node;
      this.tail = node;
    }
    this.length += 1;
    return node;
  }

  insertAt(index, value) {
    if (index <= 0) {
      const node = { id: `n_${Math.random().toString(36).slice(2, 8)}`, value, prev: null, next: this.head };
      if (this.head) this.head.prev = node;
      else this.tail = node;
      this.head = node;
      this.length += 1;
      return node;
    }
    if (index >= this.length) return this.append(value);
    let cur = this.head;
    for (let i = 0; i < index; i++) cur = cur.next;
    const node = { id: `n_${Math.random().toString(36).slice(2, 8)}`, value, prev: cur.prev, next: cur };
    cur.prev.next = node;
    cur.prev = node;
    this.length += 1;
    return node;
  }

  deleteAt(index) {
    if (index < 0 || index >= this.length || !this.head) return null;
    let cur = this.head;
    for (let i = 0; i < index; i++) cur = cur.next;
    if (cur.prev) cur.prev.next = cur.next;
    else this.head = cur.next;
    if (cur.next) cur.next.prev = cur.prev;
    else this.tail = cur.prev;
    this.length -= 1;
    return cur.value;
  }

  reverse() {
    let cur = this.head;
    let temp = null;
    while (cur) {
      temp = cur.prev;
      cur.prev = cur.next;
      cur.next = temp;
      cur = cur.prev;
    }
    temp = this.head;
    this.head = this.tail;
    this.tail = temp;
  }

  toArray() {
    const out = [];
    let cur = this.head;
    while (cur) {
      out.push({ id: cur.id, value: cur.value });
      cur = cur.next;
    }
    return out;
  }
}

// ─── 3. Stack (LIFO) + Bracket Checker ────────────────────────────────────────
export class ArrayStack {
  constructor() {
    this.items = [];
  }
  push(v) { this.items.push(v); }
  pop() { return this.items.length ? this.items.pop() : null; }
  peek() { return this.items.length ? this.items[this.items.length - 1] : null; }
  isEmpty() { return this.items.length === 0; }
  toArray() { return [...this.items]; }
}

export function checkBalancedBrackets(expr) {
  const stack = new ArrayStack();
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const steps = [];
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if ('([{'.includes(ch)) {
      stack.push(ch);
      steps.push({ i, ch, action: `push '${ch}'`, stack: stack.toArray() });
    } else if (')]}'.includes(ch)) {
      const top = stack.pop();
      if (top !== pairs[ch]) {
        steps.push({ i, ch, action: `mismatch '${ch}' vs '${top}'`, stack: stack.toArray() });
        return { balanced: false, steps };
      }
      steps.push({ i, ch, action: `pop '${top}' matches '${ch}'`, stack: stack.toArray() });
    }
  }
  return { balanced: stack.isEmpty(), steps };
}

// ─── 4. FIFO Queue, Binary Max-Heap Priority Queue, Deque ─────────────────────
export class FifoQueue {
  constructor() { this.items = []; }
  enqueue(v) { this.items.push(v); }
  dequeue() { return this.items.length ? this.items.shift() : null; }
  toArray() { return [...this.items]; }
}

export class MaxPriorityQueue {
  constructor() { this.heap = []; }

  // Higher priority number = served first (e.g. E-STOP = 100)
  enqueue(item) {
    this.heap.push(item);
    this._siftUp(this.heap.length - 1);
  }

  dequeue() {
    if (!this.heap.length) return null;
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length) {
      this.heap[0] = last;
      this._siftDown(0);
    }
    return top;
  }

  _siftUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.heap[parent].priority >= this.heap[idx].priority) break;
      [this.heap[parent], this.heap[idx]] = [this.heap[idx], this.heap[parent]];
      idx = parent;
    }
  }

  _siftDown(idx) {
    const n = this.heap.length;
    while (true) {
      let largest = idx;
      const l = 2 * idx + 1;
      const r = 2 * idx + 2;
      if (l < n && this.heap[l].priority > this.heap[largest].priority) largest = l;
      if (r < n && this.heap[r].priority > this.heap[largest].priority) largest = r;
      if (largest === idx) break;
      [this.heap[idx], this.heap[largest]] = [this.heap[largest], this.heap[idx]];
      idx = largest;
    }
  }

  toArray() { return [...this.heap]; }
}

// ─── 5. Hash Table with Separate Chaining ─────────────────────────────────────
export class HashTableChaining {
  constructor(bucketCount = 8) {
    this.bucketCount = bucketCount;
    this.buckets = Array.from({ length: bucketCount }, () => []);
  }

  hash(key) {
    let sum = 0;
    for (let i = 0; i < key.length; i++) sum = (sum * 31 + key.charCodeAt(i)) % this.bucketCount;
    return sum;
  }

  set(key, value) {
    const idx = this.hash(key);
    const chain = this.buckets[idx];
    const existing = chain.find((e) => e.key === key);
    if (existing) existing.value = value;
    else chain.push({ key, value });
    return { bucket: idx, collision: chain.length > 1 };
  }

  get(key) {
    const idx = this.hash(key);
    const found = this.buckets[idx].find((e) => e.key === key);
    return { bucket: idx, value: found ? found.value : null };
  }

  delete(key) {
    const idx = this.hash(key);
    const before = this.buckets[idx].length;
    this.buckets[idx] = this.buckets[idx].filter((e) => e.key !== key);
    return this.buckets[idx].length < before;
  }
}

// ─── 6. Binary Search Tree ────────────────────────────────────────────────────
export class BinarySearchTree {
  constructor() { this.root = null; }

  insert(val) {
    const node = { val, left: null, right: null };
    if (!this.root) { this.root = node; return; }
    let cur = this.root;
    while (true) {
      if (val === cur.val) return;
      if (val < cur.val) {
        if (!cur.left) { cur.left = node; return; }
        cur = cur.left;
      } else {
        if (!cur.right) { cur.right = node; return; }
        cur = cur.right;
      }
    }
  }

  search(val) {
    let cur = this.root;
    const path = [];
    while (cur) {
      path.push(cur.val);
      if (val === cur.val) return { found: true, path };
      cur = val < cur.val ? cur.left : cur.right;
    }
    return { found: false, path };
  }

  delete(val) {
    const del = (node, v) => {
      if (!node) return null;
      if (v < node.val) { node.left = del(node.left, v); return node; }
      if (v > node.val) { node.right = del(node.right, v); return node; }
      if (!node.left) return node.right;
      if (!node.right) return node.left;
      let succ = node.right;
      while (succ.left) succ = succ.left;
      node.val = succ.val;
      node.right = del(node.right, succ.val);
      return node;
    };
    this.root = del(this.root, val);
  }

  traverse(order = 'inorder') {
    const res = [];
    if (order === 'level') {
      if (!this.root) return res;
      const q = [this.root];
      while (q.length) {
        const n = q.shift();
        res.push(n.val);
        if (n.left) q.push(n.left);
        if (n.right) q.push(n.right);
      }
      return res;
    }
    const dfs = (n) => {
      if (!n) return;
      if (order === 'preorder') res.push(n.val);
      dfs(n.left);
      if (order === 'inorder') res.push(n.val);
      dfs(n.right);
      if (order === 'postorder') res.push(n.val);
    };
    dfs(this.root);
    return res;
  }
}

// ─── 7. Grid Path Planning (BFS, DFS, Dijkstra, A*) ───────────────────────────
export function gridPathfind(rows, cols, start, goal, obstaclesSet, algo = 'astar') {
  const key = (r, c) => `${r},${c}`;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const visitedOrder = [];
  const parent = new Map();
  const seen = new Set([key(start[0], start[1])]);

  if (algo === 'bfs' || algo === 'dfs') {
    const frontier = [start];
    while (frontier.length) {
      const [r, c] = algo === 'bfs' ? frontier.shift() : frontier.pop();
      visitedOrder.push([r, c]);
      if (r === goal[0] && c === goal[1]) break;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const nk = key(nr, nc);
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !obstaclesSet.has(nk) && !seen.has(nk)) {
          seen.add(nk);
          parent.set(nk, [r, c]);
          frontier.push([nr, nc]);
        }
      }
    }
  } else {
    // Dijkstra or A*
    const gScore = new Map([[key(start[0], start[1]), 0]]);
    const pq = [{ pos: start, f: 0 }];
    const closed = new Set();
    while (pq.length) {
      pq.sort((a, b) => a.f - b.f);
      const { pos: [r, c] } = pq.shift();
      const k = key(r, c);
      if (closed.has(k)) continue;
      closed.add(k);
      visitedOrder.push([r, c]);
      if (r === goal[0] && c === goal[1]) break;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const nk = key(nr, nc);
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || obstaclesSet.has(nk)) continue;
        const tentG = (gScore.get(k) ?? Infinity) + 1;
        if (tentG < (gScore.get(nk) ?? Infinity)) {
          gScore.set(nk, tentG);
          parent.set(nk, [r, c]);
          const h = algo === 'astar' ? Math.abs(nr - goal[0]) + Math.abs(nc - goal[1]) : 0;
          pq.push({ pos: [nr, nc], f: tentG + h });
        }
      }
    }
  }

  // Reconstruct path
  const path = [];
  let cur = goal;
  if (parent.has(key(goal[0], goal[1])) || (start[0] === goal[0] && start[1] === goal[1])) {
    while (cur) {
      path.unshift(cur);
      if (cur[0] === start[0] && cur[1] === start[1]) break;
      cur = parent.get(key(cur[0], cur[1]));
    }
  }
  return { visitedOrder, path };
}

// ─── 8. Sorting & Searching (Step-Recorded) ───────────────────────────────────
export function runSortWithSteps(arr, algo = 'quick') {
  const a = [...arr];
  const steps = [{ array: [...a], active: [], comparisons: 0, swaps: 0 }];
  let comparisons = 0;
  let swaps = 0;
  const snap = (active = []) => steps.push({ array: [...a], active, comparisons, swaps });

  if (algo === 'bubble') {
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        comparisons += 1;
        if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swaps += 1; }
        snap([j, j + 1]);
      }
    }
  } else if (algo === 'selection') {
    for (let i = 0; i < a.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < a.length; j++) {
        comparisons += 1;
        if (a[j] < a[minIdx]) minIdx = j;
        snap([i, j]);
      }
      if (minIdx !== i) { [a[i], a[minIdx]] = [a[minIdx], a[i]]; swaps += 1; snap([i, minIdx]); }
    }
  } else if (algo === 'insertion') {
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons += 1;
        if (a[j] > key) { a[j + 1] = a[j]; swaps += 1; snap([j, j + 1]); j -= 1; }
        else break;
      }
      a[j + 1] = key;
      snap([j + 1]);
    }
  } else if (algo === 'merge') {
    const mergeSort = (l, r) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(l, m);
      mergeSort(m + 1, r);
      const merged = [];
      let i = l; let j = m + 1;
      while (i <= m && j <= r) {
        comparisons += 1;
        if (a[i] <= a[j]) merged.push(a[i++]);
        else merged.push(a[j++]);
      }
      while (i <= m) merged.push(a[i++]);
      while (j <= r) merged.push(a[j++]);
      for (let k = 0; k < merged.length; k++) { a[l + k] = merged[k]; swaps += 1; snap([l + k]); }
    };
    mergeSort(0, a.length - 1);
  } else if (algo === 'quick') {
    const qs = (l, r) => {
      if (l >= r) return;
      const pivot = a[r];
      let i = l;
      for (let j = l; j < r; j++) {
        comparisons += 1;
        if (a[j] < pivot) { [a[i], a[j]] = [a[j], a[i]]; swaps += 1; snap([i, j]); i += 1; }
      }
      [a[i], a[r]] = [a[r], a[i]]; swaps += 1; snap([i, r]);
      qs(l, i - 1);
      qs(i + 1, r);
    };
    qs(0, a.length - 1);
  } else if (algo === 'heap') {
    const heapify = (n, i) => {
      let largest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n) { comparisons += 1; if (a[l] > a[largest]) largest = l; }
      if (r < n) { comparisons += 1; if (a[r] > a[largest]) largest = r; }
      if (largest !== i) { [a[i], a[largest]] = [a[largest], a[i]]; swaps += 1; snap([i, largest]); heapify(n, largest); }
    };
    for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) heapify(a.length, i);
    for (let i = a.length - 1; i > 0; i--) {
      [a[0], a[i]] = [a[i], a[0]]; swaps += 1; snap([0, i]);
      heapify(i, 0);
    }
  }
  return { sorted: a, steps, comparisons, swaps };
}

export function linearSearch(arr, target) {
  let checks = 0;
  for (let i = 0; i < arr.length; i++) {
    checks += 1;
    if (arr[i] === target) return { index: i, checks };
  }
  return { index: -1, checks };
}

export function binarySearch(sortedArr, target) {
  let lo = 0;
  let hi = sortedArr.length - 1;
  let checks = 0;
  while (lo <= hi) {
    checks += 1;
    const mid = Math.floor((lo + hi) / 2);
    if (sortedArr[mid] === target) return { index: mid, checks };
    if (sortedArr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return { index: -1, checks };
}

// ─── 9. Recursion & Dynamic Programming ───────────────────────────────────────
export function fibCompare(n) {
  let plainCalls = 0;
  const plainTree = [];
  const fPlain = (k, depth = 0) => {
    plainCalls += 1;
    if (plainTree.length < 40) plainTree.push({ k, depth });
    if (k <= 1) return k;
    return fPlain(k - 1, depth + 1) + fPlain(k - 2, depth + 1);
  };

  let memoCalls = 0;
  const memo = {};
  const fMemo = (k) => {
    memoCalls += 1;
    if (k in memo) return memo[k];
    if (k <= 1) return (memo[k] = k);
    return (memo[k] = fMemo(k - 1) + fMemo(k - 2));
  };

  const value = fPlain(n);
  fMemo(n);
  return { value, plainCalls, memoCalls, plainTree };
}

export function solveKnapsack01(items, capacity) {
  const n = items.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    const { weight, value } = items[i - 1];
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w];
      if (weight <= w) {
        dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - weight] + value);
      }
    }
  }
  return { maxValue: dp[n][capacity], table: dp };
}
