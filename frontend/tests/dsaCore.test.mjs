import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RingBuffer,
  DoublyLinkedList,
  ArrayStack,
  checkBalancedBrackets,
  FifoQueue,
  MaxPriorityQueue,
  HashTableChaining,
  BinarySearchTree,
  gridPathfind,
  runSortWithSteps,
  linearSearch,
  binarySearch,
  fibCompare,
  solveKnapsack01,
} from '../src/utils/dsaCore.js';

test('RingBuffer overwrites oldest when full', () => {
  const rb = new RingBuffer(3);
  rb.push(1); rb.push(2); rb.push(3); rb.push(4);
  assert.deepEqual(rb.toArray(), [2, 3, 4]);
});

test('DoublyLinkedList insert, delete, reverse', () => {
  const ll = new DoublyLinkedList();
  ll.append('A'); ll.append('B'); ll.append('C');
  ll.deleteAt(1);
  ll.reverse();
  assert.deepEqual(ll.toArray().map((n) => n.value), ['C', 'A']);
});

test('ArrayStack & Balanced Brackets', () => {
  const st = new ArrayStack();
  st.push(10); st.push(20);
  assert.equal(st.pop(), 20);
  assert.equal(checkBalancedBrackets('{[()]}').balanced, true);
  assert.equal(checkBalancedBrackets('{[(])}').balanced, false);
});

test('FIFO Queue & MaxPriorityQueue heap order', () => {
  const q = new FifoQueue();
  q.enqueue('a'); q.enqueue('b');
  assert.equal(q.dequeue(), 'a');

  const pq = new MaxPriorityQueue();
  pq.enqueue({ cmd: 'JOG', priority: 20 });
  pq.enqueue({ cmd: 'E-STOP', priority: 100 });
  pq.enqueue({ cmd: 'VOICE', priority: 40 });
  assert.equal(pq.dequeue().cmd, 'E-STOP');
  assert.equal(pq.dequeue().cmd, 'VOICE');
  assert.equal(pq.dequeue().cmd, 'JOG');
});

test('HashTableChaining insert, lookup, delete', () => {
  const ht = new HashTableChaining(4);
  ht.set('FIST', 'G090');
  assert.equal(ht.get('FIST').value, 'G090');
  assert.equal(ht.delete('FIST'), true);
  assert.equal(ht.get('FIST').value, null);
});

test('BinarySearchTree insert, search, delete, inorder', () => {
  const bst = new BinarySearchTree();
  [50, 30, 70, 20, 40].forEach((v) => bst.insert(v));
  assert.equal(bst.search(40).found, true);
  bst.delete(30);
  assert.deepEqual(bst.traverse('inorder'), [20, 40, 50, 70]);
});

test('Grid Pathfinding BFS & A* find shortest path', () => {
  const obs = new Set(['1,1', '2,1']);
  const bfs = gridPathfind(4, 4, [0, 0], [0, 3], obs, 'bfs');
  const astar = gridPathfind(4, 4, [0, 0], [0, 3], obs, 'astar');
  assert.equal(bfs.path.length, 4);
  assert.equal(astar.path.length, 4);
});

test('All 6 sorting algorithms and binary search', () => {
  const input = [9, 3, 7, 1, 5, 8, 2];
  const expected = [1, 2, 3, 5, 7, 8, 9];
  for (const algo of ['bubble', 'selection', 'insertion', 'merge', 'quick', 'heap']) {
    assert.deepEqual(runSortWithSteps(input, algo).sorted, expected);
  }
  assert.equal(linearSearch(expected, 7).index, 4);
  assert.equal(binarySearch(expected, 7).index, 4);
});

test('Recursion memoisation & 0/1 Knapsack DP', () => {
  const fib = fibCompare(8);
  assert.equal(fib.value, 21);
  assert.ok(fib.memoCalls < fib.plainCalls);
  const ks = solveKnapsack01([{ weight: 2, value: 12 }, { weight: 3, value: 18 }], 5);
  assert.equal(ks.maxValue, 30);
});
