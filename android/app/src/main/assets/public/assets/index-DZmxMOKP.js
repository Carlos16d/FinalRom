// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	};
	var assign = Object.assign;
	var emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	};
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var thenable = (0, payload._result)();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));
// node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));
// node_modules/scheduler/cjs/scheduler.production.js
/**
* @license React
* scheduler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_scheduler_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	function push(heap, node) {
		var index = heap.length;
		heap.push(node);
		a: for (; 0 < index;) {
			var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
			if (0 < compare(parent, node)) heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
			else break a;
		}
	}
	function peek(heap) {
		return 0 === heap.length ? null : heap[0];
	}
	function pop(heap) {
		if (0 === heap.length) return null;
		var first = heap[0], last = heap.pop();
		if (last !== first) {
			heap[0] = last;
			a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength;) {
				var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
				if (0 > compare(left, last)) rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
				else if (rightIndex < length && 0 > compare(right, last)) heap[index] = right, heap[rightIndex] = last, index = rightIndex;
				else break a;
			}
		}
		return first;
	}
	function compare(a, b) {
		var diff = a.sortIndex - b.sortIndex;
		return 0 !== diff ? diff : a.id - b.id;
	}
	exports.unstable_now = void 0;
	if ("object" === typeof performance && "function" === typeof performance.now) {
		var localPerformance = performance;
		exports.unstable_now = function() {
			return localPerformance.now();
		};
	} else {
		var localDate = Date, initialTime = localDate.now();
		exports.unstable_now = function() {
			return localDate.now() - initialTime;
		};
	}
	var taskQueue = [];
	var timerQueue = [];
	var taskIdCounter = 1;
	var currentTask = null;
	var currentPriorityLevel = 3;
	var isPerformingWork = !1;
	var isHostCallbackScheduled = !1;
	var isHostTimeoutScheduled = !1;
	var needsPaint = !1;
	var localSetTimeout = "function" === typeof setTimeout ? setTimeout : null;
	var localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null;
	var localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
	function advanceTimers(currentTime) {
		for (var timer = peek(timerQueue); null !== timer;) {
			if (null === timer.callback) pop(timerQueue);
			else if (timer.startTime <= currentTime) pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
			else break;
			timer = peek(timerQueue);
		}
	}
	function handleTimeout(currentTime) {
		isHostTimeoutScheduled = !1;
		advanceTimers(currentTime);
		if (!isHostCallbackScheduled) if (null !== peek(taskQueue)) isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline());
		else {
			var firstTimer = peek(timerQueue);
			null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
		}
	}
	var isMessageLoopRunning = !1;
	var taskTimeoutID = -1;
	var frameInterval = 5;
	var startTime = -1;
	function shouldYieldToHost() {
		return needsPaint ? !0 : exports.unstable_now() - startTime < frameInterval ? !1 : !0;
	}
	function performWorkUntilDeadline() {
		needsPaint = !1;
		if (isMessageLoopRunning) {
			var currentTime = exports.unstable_now();
			startTime = currentTime;
			var hasMoreWork = !0;
			try {
				a: {
					isHostCallbackScheduled = !1;
					isHostTimeoutScheduled && (isHostTimeoutScheduled = !1, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
					isPerformingWork = !0;
					var previousPriorityLevel = currentPriorityLevel;
					try {
						b: {
							advanceTimers(currentTime);
							for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost());) {
								var callback = currentTask.callback;
								if ("function" === typeof callback) {
									currentTask.callback = null;
									currentPriorityLevel = currentTask.priorityLevel;
									var continuationCallback = callback(currentTask.expirationTime <= currentTime);
									currentTime = exports.unstable_now();
									if ("function" === typeof continuationCallback) {
										currentTask.callback = continuationCallback;
										advanceTimers(currentTime);
										hasMoreWork = !0;
										break b;
									}
									currentTask === peek(taskQueue) && pop(taskQueue);
									advanceTimers(currentTime);
								} else pop(taskQueue);
								currentTask = peek(taskQueue);
							}
							if (null !== currentTask) hasMoreWork = !0;
							else {
								var firstTimer = peek(timerQueue);
								null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
								hasMoreWork = !1;
							}
						}
						break a;
					} finally {
						currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = !1;
					}
					hasMoreWork = void 0;
				}
			} finally {
				hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = !1;
			}
		}
	}
	var schedulePerformWorkUntilDeadline;
	if ("function" === typeof localSetImmediate) schedulePerformWorkUntilDeadline = function() {
		localSetImmediate(performWorkUntilDeadline);
	};
	else if ("undefined" !== typeof MessageChannel) {
		var channel = new MessageChannel(), port = channel.port2;
		channel.port1.onmessage = performWorkUntilDeadline;
		schedulePerformWorkUntilDeadline = function() {
			port.postMessage(null);
		};
	} else schedulePerformWorkUntilDeadline = function() {
		localSetTimeout(performWorkUntilDeadline, 0);
	};
	function requestHostTimeout(callback, ms) {
		taskTimeoutID = localSetTimeout(function() {
			callback(exports.unstable_now());
		}, ms);
	}
	exports.unstable_IdlePriority = 5;
	exports.unstable_ImmediatePriority = 1;
	exports.unstable_LowPriority = 4;
	exports.unstable_NormalPriority = 3;
	exports.unstable_Profiling = null;
	exports.unstable_UserBlockingPriority = 2;
	exports.unstable_cancelCallback = function(task) {
		task.callback = null;
	};
	exports.unstable_forceFrameRate = function(fps) {
		0 > fps || 125 < fps ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
	};
	exports.unstable_getCurrentPriorityLevel = function() {
		return currentPriorityLevel;
	};
	exports.unstable_next = function(eventHandler) {
		switch (currentPriorityLevel) {
			case 1:
			case 2:
			case 3:
				var priorityLevel = 3;
				break;
			default: priorityLevel = currentPriorityLevel;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_requestPaint = function() {
		needsPaint = !0;
	};
	exports.unstable_runWithPriority = function(priorityLevel, eventHandler) {
		switch (priorityLevel) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: priorityLevel = 3;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_scheduleCallback = function(priorityLevel, callback, options) {
		var currentTime = exports.unstable_now();
		"object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
		switch (priorityLevel) {
			case 1:
				var timeout = -1;
				break;
			case 2:
				timeout = 250;
				break;
			case 5:
				timeout = 0x3fffffff;
				break;
			case 4:
				timeout = 1e4;
				break;
			default: timeout = 5e3;
		}
		timeout = options + timeout;
		priorityLevel = {
			id: taskIdCounter++,
			callback,
			priorityLevel,
			startTime: options,
			expirationTime: timeout,
			sortIndex: -1
		};
		options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = !0, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline())));
		return priorityLevel;
	};
	exports.unstable_shouldYield = shouldYieldToHost;
	exports.unstable_wrapCallback = function(callback) {
		var parentPriorityLevel = currentPriorityLevel;
		return function() {
			var previousPriorityLevel = currentPriorityLevel;
			currentPriorityLevel = parentPriorityLevel;
			try {
				return callback.apply(this, arguments);
			} finally {
				currentPriorityLevel = previousPriorityLevel;
			}
		};
	};
}));
// node_modules/scheduler/index.js
var require_scheduler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_scheduler_production();
}));
// node_modules/react-dom/cjs/react-dom.production.js
/**
* @license React
* react-dom.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var React = require_react();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function noop() {}
	var Internals = {
		d: {
			f: noop,
			r: function() {
				throw Error(formatProdErrorMessage(522));
			},
			D: noop,
			C: noop,
			L: noop,
			m: noop,
			X: noop,
			S: noop,
			M: noop
		},
		p: 0,
		findDOMNode: null
	};
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key");
	function createPortal$1(children, containerInfo, implementation) {
		var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
		return {
			$$typeof: REACT_PORTAL_TYPE,
			key: null == key ? null : key === REACT_OPTIMISTIC_KEY ? REACT_OPTIMISTIC_KEY : "" + key,
			children,
			containerInfo,
			implementation
		};
	}
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function getCrossOriginStringAs(as, input) {
		if ("font" === as) return "";
		if ("string" === typeof input) return "use-credentials" === input ? input : "";
	}
	exports.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
	exports.browser = function(reason) {
		return {
			$$typeof: REACT_RECOVERABLE_TYPE,
			_reason: reason
		};
	};
	exports.createPortal = function(children, container) {
		var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
		if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType) throw Error(formatProdErrorMessage(299));
		return createPortal$1(children, container, null, key);
	};
	exports.flushSync = function(fn) {
		var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
		try {
			if (ReactSharedInternals.T = null, Internals.p = 2, fn) return fn();
		} finally {
			ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f();
		}
	};
	exports.preconnect = function(href, options) {
		"string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
	};
	exports.prefetchDNS = function(href) {
		"string" === typeof href && Internals.d.D(href);
	};
	exports.preinit = function(href, options) {
		if ("string" === typeof href && options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
			"style" === as ? Internals.d.S(href, "string" === typeof options.precedence ? options.precedence : void 0, {
				crossOrigin,
				integrity,
				fetchPriority
			}) : "script" === as && Internals.d.X(href, {
				crossOrigin,
				integrity,
				fetchPriority,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0
			});
		}
	};
	exports.preinitModule = function(href, options) {
		if ("string" === typeof href) if ("object" === typeof options && null !== options) {
			if (null == options.as || "script" === options.as) {
				var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
				Internals.d.M(href, {
					crossOrigin,
					integrity: "string" === typeof options.integrity ? options.integrity : void 0,
					nonce: "string" === typeof options.nonce ? options.nonce : void 0,
					fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
				});
			}
		} else options ?? Internals.d.M(href);
	};
	exports.preload = function(href, options) {
		if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin);
			Internals.d.L(href, as, {
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				type: "string" === typeof options.type ? options.type : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
				referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
				imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
				imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
				media: "string" === typeof options.media ? options.media : void 0
			});
		}
	};
	exports.preloadModule = function(href, options) {
		if ("string" === typeof href) if (options) {
			var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
			Internals.d.m(href, {
				as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
			});
		} else Internals.d.m(href);
	};
	exports.requestFormReset = function(form) {
		Internals.d.r(form);
	};
	exports.unstable_batchedUpdates = function(fn, a) {
		return fn(a);
	};
	exports.useFormState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useFormState(action, initialState, permalink);
	};
	exports.useFormStatus = function() {
		return ReactSharedInternals.H.useHostTransitionStatus();
	};
	exports.version = "19.3.1";
}));
// node_modules/react-dom/index.js
var require_react_dom = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_production();
}));
// node_modules/react-dom/cjs/react-dom-client.production.js
/**
* @license React
* react-dom-client.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_client_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scheduler = require_scheduler();
	var React = require_react();
	var ReactDOM = require_react_dom();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function isValidContainer(node) {
		return !(!node || 1 !== node.nodeType && 9 !== node.nodeType && 11 !== node.nodeType);
	}
	function getNearestMountedFiber(fiber) {
		for (var node = fiber, nextNode = node; nextNode && !nextNode.alternate;) node = nextNode, 0 !== (node.flags & 4098) && (fiber = node.return), nextNode = node.return;
		for (; node.return;) node = node.return;
		return 3 === node.tag ? fiber : null;
	}
	function getSuspenseInstanceFromFiber(fiber) {
		if (13 === fiber.tag) {
			var suspenseState = fiber.memoizedState;
			null === suspenseState && (fiber = fiber.alternate, null !== fiber && (suspenseState = fiber.memoizedState));
			if (null !== suspenseState) return suspenseState.dehydrated;
		}
		return null;
	}
	function getActivityInstanceFromFiber(fiber) {
		if (31 === fiber.tag) {
			var activityState = fiber.memoizedState;
			null === activityState && (fiber = fiber.alternate, null !== fiber && (activityState = fiber.memoizedState));
			if (null !== activityState) return activityState.dehydrated;
		}
		return null;
	}
	function assertIsMounted(fiber) {
		if (getNearestMountedFiber(fiber) !== fiber) throw Error(formatProdErrorMessage(188));
	}
	function findCurrentFiberUsingSlowPath(fiber) {
		var alternate = fiber.alternate;
		if (!alternate) {
			alternate = getNearestMountedFiber(fiber);
			if (null === alternate) throw Error(formatProdErrorMessage(188));
			return alternate !== fiber ? null : fiber;
		}
		for (var a = fiber, b = alternate;;) {
			var parentA = a.return;
			if (null === parentA) break;
			var parentB = parentA.alternate;
			if (null === parentB) {
				b = parentA.return;
				if (null !== b) {
					a = b;
					continue;
				}
				break;
			}
			if (parentA.child === parentB.child) {
				for (parentB = parentA.child; parentB;) {
					if (parentB === a) return assertIsMounted(parentA), fiber;
					if (parentB === b) return assertIsMounted(parentA), alternate;
					parentB = parentB.sibling;
				}
				throw Error(formatProdErrorMessage(188));
			}
			if (a.return !== b.return) a = parentA, b = parentB;
			else {
				for (var didFindChild = !1, child$0 = parentA.child; child$0;) {
					if (child$0 === a) {
						didFindChild = !0;
						a = parentA;
						b = parentB;
						break;
					}
					if (child$0 === b) {
						didFindChild = !0;
						b = parentA;
						a = parentB;
						break;
					}
					child$0 = child$0.sibling;
				}
				if (!didFindChild) {
					for (child$0 = parentB.child; child$0;) {
						if (child$0 === a) {
							didFindChild = !0;
							a = parentB;
							b = parentA;
							break;
						}
						if (child$0 === b) {
							didFindChild = !0;
							b = parentB;
							a = parentA;
							break;
						}
						child$0 = child$0.sibling;
					}
					if (!didFindChild) throw Error(formatProdErrorMessage(189));
				}
			}
			if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
		}
		if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
		return a.stateNode.current === a ? fiber : alternate;
	}
	function findCurrentHostFiberImpl(node) {
		var tag = node.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
		for (node = node.child; null !== node;) {
			tag = findCurrentHostFiberImpl(node);
			if (null !== tag) return tag;
			node = node.sibling;
		}
		return null;
	}
	function traverseVisibleInstancesAndTextInstances(child, searchWithinHosts, fn, a, b, c) {
		for (; null !== child;) {
			if ((5 === child.tag || 27 === child.tag || 6 === child.tag) && fn(child, a, b, c) || (22 !== child.tag || null === child.memoizedState) && (searchWithinHosts || 5 !== child.tag && 27 !== child.tag) && traverseVisibleInstancesAndTextInstances(child.child, searchWithinHosts, fn, a, b, c)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getFragmentParentInstanceOrContainerFiber(fiber) {
		for (fiber = fiber.return; null !== fiber;) {
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) return fiber;
			fiber = fiber.return;
		}
		return null;
	}
	function fiberIsPortaledIntoHost(fiber) {
		var foundPortalParent = !1;
		for (fiber = fiber.return; null !== fiber;) {
			4 === fiber.tag && (foundPortalParent = !0);
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) break;
			fiber = fiber.return;
		}
		return foundPortalParent;
	}
	function getFragmentInstanceOrTextInstanceSiblings(fiber) {
		var result = [null, null], parentHostFiber = getFragmentParentInstanceOrContainerFiber(fiber);
		if (null === parentHostFiber) return result;
		findFragmentInstanceOrTextInstanceSiblings(result, fiber, parentHostFiber.child, { foundSelf: !1 });
		return result;
	}
	function findFragmentInstanceOrTextInstanceSiblings(result, self, child, state) {
		for (; null !== child;) {
			if (child === self) state.foundSelf = !0;
			else if (5 === child.tag || 27 === child.tag || 6 === child.tag) {
				if (state.foundSelf) return result[1] = child, !0;
				result[0] = child;
			} else if ((22 !== child.tag || null === child.memoizedState) && findFragmentInstanceOrTextInstanceSiblings(result, self, child.child, state)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getInstanceFromHostFiber(fiber) {
		switch (fiber.tag) {
			case 5:
			case 27:
			case 6: return fiber.stateNode;
			case 3: return fiber.stateNode.containerInfo;
			default: throw Error(formatProdErrorMessage(559));
		}
	}
	var searchTarget = null;
	var searchBoundary = null;
	function isFiberPrecedingCheck(child, target, boundary) {
		return child === boundary ? !0 : child === target ? (searchTarget = child, !0) : !1;
	}
	function isFiberFollowingCheck(child, target, boundary) {
		return child === boundary ? (searchBoundary = child, !1) : child === target ? (null !== searchBoundary && (searchTarget = child), !0) : !1;
	}
	function getParentForFragmentAncestors(inst) {
		if (null === inst) return null;
		do
			inst = null === inst ? null : inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag && 3 !== inst.tag);
		return inst ? inst : null;
	}
	function getLowestCommonAncestor(instA, instB, getParent) {
		for (var depthA = 0, tempA = instA; tempA; tempA = getParent(tempA)) depthA++;
		tempA = 0;
		for (var tempB = instB; tempB; tempB = getParent(tempB)) tempA++;
		for (; 0 < depthA - tempA;) instA = getParent(instA), depthA--;
		for (; 0 < tempA - depthA;) instB = getParent(instB), tempA--;
		for (; depthA--;) {
			if (instA === instB || null !== instB && instA === instB.alternate) return instA;
			instA = getParent(instA);
			instB = getParent(instB);
		}
		return null;
	}
	var assign = Object.assign;
	var REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element");
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
	var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
	function getComponentNameFromType(type) {
		if (null == type) return null;
		if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
		if ("string" === typeof type) return type;
		switch (type) {
			case REACT_FRAGMENT_TYPE: return "Fragment";
			case REACT_PROFILER_TYPE: return "Profiler";
			case REACT_STRICT_MODE_TYPE: return "StrictMode";
			case REACT_SUSPENSE_TYPE: return "Suspense";
			case REACT_SUSPENSE_LIST_TYPE: return "SuspenseList";
			case REACT_ACTIVITY_TYPE: return "Activity";
			case REACT_VIEW_TRANSITION_TYPE: return "ViewTransition";
		}
		if ("object" === typeof type) switch (type.$$typeof) {
			case REACT_PORTAL_TYPE: return "Portal";
			case REACT_CONTEXT_TYPE: return type.displayName || "Context";
			case REACT_CONSUMER_TYPE: return (type._context.displayName || "Context") + ".Consumer";
			case REACT_FORWARD_REF_TYPE:
				var innerType = type.render;
				type = type.displayName;
				type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
				return type;
			case REACT_MEMO_TYPE: return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
			case REACT_LAZY_TYPE:
				innerType = type._payload;
				type = type._init;
				try {
					return getComponentNameFromType(type(innerType));
				} catch (x) {}
		}
		return null;
	}
	var isArrayImpl = Array.isArray;
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var ReactDOMSharedInternals = ReactDOM.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var sharedNotPendingObject = {
		pending: !1,
		data: null,
		method: null,
		action: null
	};
	var valueStack = [];
	var index = -1;
	function createCursor(defaultValue) {
		return { current: defaultValue };
	}
	function pop(cursor) {
		0 > index || (cursor.current = valueStack[index], valueStack[index] = null, index--);
	}
	function push(cursor, value) {
		index++;
		valueStack[index] = cursor.current;
		cursor.current = value;
	}
	var contextStackCursor = createCursor(null);
	var contextFiberStackCursor = createCursor(null);
	var rootInstanceStackCursor = createCursor(null);
	var hostTransitionProviderCursor = createCursor(null);
	function pushHostContainer(fiber, nextRootInstance) {
		push(rootInstanceStackCursor, nextRootInstance);
		push(contextFiberStackCursor, fiber);
		push(contextStackCursor, null);
		switch (nextRootInstance.nodeType) {
			case 9:
			case 11:
				fiber = (fiber = nextRootInstance.documentElement) ? (fiber = fiber.namespaceURI) ? getOwnHostContext(fiber) : 0 : 0;
				break;
			default: if (fiber = nextRootInstance.tagName, nextRootInstance = nextRootInstance.namespaceURI) nextRootInstance = getOwnHostContext(nextRootInstance), fiber = getChildHostContextProd(nextRootInstance, fiber);
			else switch (fiber) {
				case "svg":
					fiber = 1;
					break;
				case "math":
					fiber = 2;
					break;
				default: fiber = 0;
			}
		}
		pop(contextStackCursor);
		push(contextStackCursor, fiber);
	}
	function popHostContainer() {
		pop(contextStackCursor);
		pop(contextFiberStackCursor);
		pop(rootInstanceStackCursor);
	}
	function pushHostContext(fiber) {
		var stateHook = fiber.memoizedState;
		null !== stateHook && (HostTransitionContext._currentValue = stateHook.memoizedState, push(hostTransitionProviderCursor, fiber));
		stateHook = contextStackCursor.current;
		var JSCompiler_inline_result = getChildHostContextProd(stateHook, fiber.type);
		stateHook !== JSCompiler_inline_result && (push(contextFiberStackCursor, fiber), push(contextStackCursor, JSCompiler_inline_result));
	}
	function popHostContext(fiber) {
		contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
		hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), HostTransitionContext._currentValue = sharedNotPendingObject);
	}
	var prefix;
	var suffix;
	function describeBuiltInComponentFrame(name) {
		if (void 0 === prefix) try {
			throw Error();
		} catch (x) {
			var match = x.stack.trim().match(/\n( *(at )?)/);
			prefix = match && match[1] || "";
			suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + prefix + name + suffix;
	}
	var reentry = !1;
	function describeNativeComponentFrame(fn, construct) {
		if (!fn || reentry) return "";
		reentry = !0;
		var previousPrepareStackTrace = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var RunInRootFrame = { DetermineComponentFrameRoot: function() {
				try {
					if (construct) {
						var Fake = function() {
							throw Error();
						};
						Object.defineProperty(Fake.prototype, "props", { set: function() {
							throw Error();
						} });
						if ("object" === typeof Reflect && Reflect.construct) {
							try {
								Reflect.construct(Fake, []);
							} catch (x) {
								var control = x;
							}
							Reflect.construct(fn, [], Fake);
						} else {
							try {
								Fake.call();
							} catch (x$1) {
								control = x$1;
							}
							Fake = !1;
							try {
								var prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
								Object.defineProperty(fn.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								});
								Fake = !0;
								new fn();
							} finally {
								Fake && (void 0 !== prevProps ? Object.defineProperty(fn.prototype, "props", prevProps) : delete fn.prototype.props);
							}
						}
					} else {
						try {
							throw Error();
						} catch (x$2) {
							control = x$2;
						}
						(Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {});
					}
				} catch (sample) {
					if (sample && control && "string" === typeof sample.stack) return [sample.stack, control.stack];
				}
				return [null, null];
			} };
			RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
			namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
			if (sampleStack && controlStack) {
				var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
				for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot");) RunInRootFrame++;
				for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes("DetermineComponentFrameRoot");) namePropDescriptor++;
				if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length) for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor];) namePropDescriptor--;
				for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--) if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
					if (1 !== RunInRootFrame || 1 !== namePropDescriptor) do
						if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
							var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
							fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
							return frame;
						}
					while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
					break;
				}
			}
		} finally {
			reentry = !1, Error.prepareStackTrace = previousPrepareStackTrace;
		}
		return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
	}
	function describeFiber(fiber, childFiber) {
		switch (fiber.tag) {
			case 26:
			case 27:
			case 5: return describeBuiltInComponentFrame(fiber.type);
			case 16: return describeBuiltInComponentFrame("Lazy");
			case 13: return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
			case 19: return describeBuiltInComponentFrame("SuspenseList");
			case 0:
			case 15: return describeNativeComponentFrame(fiber.type, !1);
			case 11: return describeNativeComponentFrame(fiber.type.render, !1);
			case 1: return describeNativeComponentFrame(fiber.type, !0);
			case 31: return describeBuiltInComponentFrame("Activity");
			case 30: return describeBuiltInComponentFrame("ViewTransition");
			default: return "";
		}
	}
	function getStackByFiberInDevAndProd(workInProgress) {
		try {
			var info = "", previous = null;
			do
				info += describeFiber(workInProgress, previous), previous = workInProgress, workInProgress = workInProgress.return;
			while (workInProgress);
			return info;
		} catch (x) {
			return "\nError generating stack: " + x.message + "\n" + x.stack;
		}
	}
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	var scheduleCallback$3 = Scheduler.unstable_scheduleCallback;
	var cancelCallback$1 = Scheduler.unstable_cancelCallback;
	var shouldYield = Scheduler.unstable_shouldYield;
	var requestPaint = Scheduler.unstable_requestPaint;
	var now = Scheduler.unstable_now;
	var getCurrentPriorityLevel = Scheduler.unstable_getCurrentPriorityLevel;
	var ImmediatePriority = Scheduler.unstable_ImmediatePriority;
	var UserBlockingPriority = Scheduler.unstable_UserBlockingPriority;
	var NormalPriority$1 = Scheduler.unstable_NormalPriority;
	var LowPriority = Scheduler.unstable_LowPriority;
	var IdlePriority = Scheduler.unstable_IdlePriority;
	var log$1 = Scheduler.log;
	var unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue;
	var rendererID = null;
	var injectedHook = null;
	function setIsStrictModeForDevtools(newIsStrictMode) {
		"function" === typeof log$1 && unstable_setDisableYieldValue(newIsStrictMode);
		if (injectedHook && "function" === typeof injectedHook.setStrictMode) try {
			injectedHook.setStrictMode(rendererID, newIsStrictMode);
		} catch (err) {}
	}
	var clz32 = Math.clz32 ? Math.clz32 : clz32Fallback;
	var log = Math.log;
	var LN2 = Math.LN2;
	function clz32Fallback(x) {
		x >>>= 0;
		return 0 === x ? 32 : 31 - (log(x) / LN2 | 0) | 0;
	}
	var nextTransitionUpdateLane = 256;
	var nextTransitionDeferredLane = 262144;
	var nextRetryLane = 4194304;
	function getHighestPriorityLanes(lanes) {
		var pendingSyncLanes = lanes & 42;
		if (0 !== pendingSyncLanes) return pendingSyncLanes;
		switch (lanes & -lanes) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return lanes & -lanes;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return lanes & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return lanes & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return lanes;
		}
	}
	function getNextLanes(root, wipLanes, rootHasPendingCommit) {
		var pendingLanes = root.pendingLanes;
		if (0 === pendingLanes) return 0;
		var nextLanes = 0, suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
		root = root.warmLanes;
		var nonIdlePendingLanes = pendingLanes & 0x7ffffff;
		0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
		return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
	}
	function checkIfRootIsPrerendering(root, renderLanes) {
		return 0 === (root.pendingLanes & ~(root.suspendedLanes & ~root.pingedLanes) & renderLanes);
	}
	function getEntangledLanes(root, renderLanes) {
		0 !== (renderLanes & 8) && (renderLanes |= renderLanes & 32);
		var allEntangledLanes = root.entangledLanes;
		if (0 !== allEntangledLanes) for (root = root.entanglements, allEntangledLanes &= renderLanes; 0 < allEntangledLanes;) {
			var index$4 = 31 - clz32(allEntangledLanes), lane = 1 << index$4;
			renderLanes |= root[index$4];
			allEntangledLanes &= ~lane;
		}
		return renderLanes;
	}
	function computeExpirationTime(lane, currentTime) {
		switch (lane) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return currentTime + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return currentTime + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 0x8000000:
			case 268435456:
			case 536870912:
			case 0x40000000: return -1;
			default: return -1;
		}
	}
	function claimNextRetryLane() {
		var lane = nextRetryLane;
		nextRetryLane <<= 1;
		0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
		return lane;
	}
	function createLaneMap(initial) {
		for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
		return laneMap;
	}
	function markRootUpdated$1(root, updateLane) {
		root.pendingLanes |= updateLane;
		268435456 !== updateLane && (root.suspendedLanes = 0, root.pingedLanes = 0, root.warmLanes = 0);
	}
	function markRootFinished(root, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
		var previouslyPendingLanes = root.pendingLanes;
		root.pendingLanes = remainingLanes;
		root.suspendedLanes = 0;
		root.pingedLanes = 0;
		root.warmLanes = 0;
		root.expiredLanes &= remainingLanes;
		root.entangledLanes &= remainingLanes;
		root.errorRecoveryDisabledLanes &= remainingLanes;
		root.shellSuspendCounter = 0;
		var entanglements = root.entanglements, expirationTimes = root.expirationTimes, hiddenUpdates = root.hiddenUpdates;
		for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes;) {
			var index$7 = 31 - clz32(remainingLanes), lane = 1 << index$7;
			entanglements[index$7] = 0;
			expirationTimes[index$7] = -1;
			var hiddenUpdatesForLane = hiddenUpdates[index$7];
			if (null !== hiddenUpdatesForLane) for (hiddenUpdates[index$7] = null, index$7 = 0; index$7 < hiddenUpdatesForLane.length; index$7++) {
				var update = hiddenUpdatesForLane[index$7];
				null !== update && (update.lane &= -536870913);
			}
			remainingLanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, 0);
		0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root.tag && (root.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
	}
	function markSpawnedDeferredLane(root, spawnedLane, entangledLanes) {
		root.pendingLanes |= spawnedLane;
		root.suspendedLanes &= ~spawnedLane;
		var spawnedLaneIndex = 31 - clz32(spawnedLane);
		root.entangledLanes |= spawnedLane;
		root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | 0x40000000 | entangledLanes & 261930;
	}
	function markRootEntangled(root, entangledLanes) {
		var rootEntangledLanes = root.entangledLanes |= entangledLanes;
		for (root = root.entanglements; rootEntangledLanes;) {
			var index$8 = 31 - clz32(rootEntangledLanes), lane = 1 << index$8;
			lane & entangledLanes | root[index$8] & entangledLanes && (root[index$8] |= entangledLanes);
			rootEntangledLanes &= ~lane;
		}
	}
	function getBumpedLaneForHydration(root, renderLanes) {
		var renderLane = renderLanes & -renderLanes;
		renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
		return 0 !== (renderLane & (root.suspendedLanes | renderLanes)) ? 0 : renderLane;
	}
	function getBumpedLaneForHydrationByLane(lane) {
		switch (lane) {
			case 2:
				lane = 1;
				break;
			case 8:
				lane = 4;
				break;
			case 32:
				lane = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				lane = 128;
				break;
			case 268435456:
				lane = 0x8000000;
				break;
			default: lane = 0;
		}
		return lane;
	}
	function lanesToEventPriority(lanes) {
		lanes &= -lanes;
		return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 0x7ffffff) ? 32 : 268435456 : 8 : 2;
	}
	function resolveUpdatePriority() {
		var updatePriority = ReactDOMSharedInternals.p;
		if (0 !== updatePriority) return updatePriority;
		updatePriority = window.event;
		return void 0 === updatePriority ? 32 : getEventPriority(updatePriority.type);
	}
	function runWithPriority(priority, fn) {
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			return ReactDOMSharedInternals.p = priority, fn();
		} finally {
			ReactDOMSharedInternals.p = previousPriority;
		}
	}
	var randomKey = Math.random().toString(36).slice(2);
	var internalInstanceKey = "__reactFiber$" + randomKey;
	var internalPropsKey = "__reactProps$" + randomKey;
	var internalContainerInstanceKey = "__reactContainer$" + randomKey;
	var internalEventHandlersKey = "__reactEvents$" + randomKey;
	var internalEventHandlerListenersKey = "__reactListeners$" + randomKey;
	var internalEventHandlesSetKey = "__reactHandles$" + randomKey;
	var internalRootNodeResourcesKey = "__reactResources$" + randomKey;
	var internalHoistableMarker = "__reactMarker$" + randomKey;
	var internalLoadPendingKey = "__reactLoad$" + randomKey;
	function detachDeletedInstance(node) {
		delete node[internalInstanceKey];
		delete node[internalPropsKey];
		delete node[internalEventHandlerListenersKey];
		delete node[internalEventHandlesSetKey];
	}
	function getClosestInstanceFromNode(targetNode) {
		var targetInst;
		if (targetInst = targetNode[internalInstanceKey]) return targetInst;
		for (var parentNode = targetNode.parentNode; parentNode;) {
			if (targetInst = parentNode[internalContainerInstanceKey] || parentNode[internalInstanceKey]) {
				parentNode = targetInst.alternate;
				if (null !== targetInst.child || null !== parentNode && null !== parentNode.child) for (targetNode = getParentHydrationBoundary(targetNode); null !== targetNode;) {
					if (parentNode = targetNode[internalInstanceKey]) return parentNode;
					targetNode = getParentHydrationBoundary(targetNode);
				}
				return targetInst;
			}
			targetNode = parentNode;
			parentNode = targetNode.parentNode;
		}
		return null;
	}
	function getInstanceFromNode(node) {
		if (node = node[internalInstanceKey] || node[internalContainerInstanceKey]) {
			var tag = node.tag;
			if (5 === tag || 6 === tag || 13 === tag || 31 === tag || 26 === tag || 27 === tag || 3 === tag) return node;
		}
		return null;
	}
	function getNodeFromInstance(inst) {
		var tag = inst.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return inst.stateNode;
		throw Error(formatProdErrorMessage(33));
	}
	function getResourcesFromRoot(root) {
		var resources = root[internalRootNodeResourcesKey];
		resources || (resources = root[internalRootNodeResourcesKey] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		});
		return resources;
	}
	function markNodeAsHoistable(node) {
		node[internalHoistableMarker] = !0;
	}
	function clearPendingLoadOnNode(node) {
		node[internalLoadPendingKey] = void 0;
	}
	var allNativeEvents = /* @__PURE__ */ new Set();
	var registrationNameDependencies = {};
	function registerTwoPhaseEvent(registrationName, dependencies) {
		registerDirectEvent(registrationName, dependencies);
		registerDirectEvent(registrationName + "Capture", dependencies);
	}
	function registerDirectEvent(registrationName, dependencies) {
		registrationNameDependencies[registrationName] = dependencies;
		for (registrationName = 0; registrationName < dependencies.length; registrationName++) allNativeEvents.add(dependencies[registrationName]);
	}
	var VALID_ATTRIBUTE_NAME_REGEX = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
	var illegalAttributeNameCache = {};
	var validatedAttributeNameCache = {};
	function isAttributeNameSafe(attributeName) {
		if (hasOwnProperty.call(validatedAttributeNameCache, attributeName)) return !0;
		if (hasOwnProperty.call(illegalAttributeNameCache, attributeName)) return !1;
		if (VALID_ATTRIBUTE_NAME_REGEX.test(attributeName)) return validatedAttributeNameCache[attributeName] = !0;
		illegalAttributeNameCache[attributeName] = !0;
		return !1;
	}
	var viewTransitionMutationContext = !1;
	function pushMutationContext() {
		var prev = viewTransitionMutationContext;
		viewTransitionMutationContext = !1;
		return prev;
	}
	function setValueForAttribute(node, name, value) {
		if (isAttributeNameSafe(name)) if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
					node.removeAttribute(name);
					return;
				case "boolean":
					var prefix$10 = name.toLowerCase().slice(0, 5);
					if ("data-" !== prefix$10 && "aria-" !== prefix$10) {
						node.removeAttribute(name);
						return;
					}
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForKnownAttribute(node, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForNamespacedAttribute(node, namespace, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttributeNS(namespace, name, value);
		}
	}
	function getToStringValue(value) {
		switch (typeof value) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return value;
			case "object": return value;
			default: return "";
		}
	}
	function isCheckable(elem) {
		var type = elem.type;
		return (elem = elem.nodeName) && "input" === elem.toLowerCase() && ("checkbox" === type || "radio" === type);
	}
	function trackValueOnNode(node, valueField, currentValue) {
		var descriptor = Object.getOwnPropertyDescriptor(node.constructor.prototype, valueField);
		if (!node.hasOwnProperty(valueField) && "undefined" !== typeof descriptor && "function" === typeof descriptor.get && "function" === typeof descriptor.set) {
			var get = descriptor.get, set = descriptor.set;
			Object.defineProperty(node, valueField, {
				configurable: !0,
				get: function() {
					return get.call(this);
				},
				set: function(value) {
					currentValue = "" + value;
					set.call(this, value);
				}
			});
			Object.defineProperty(node, valueField, { enumerable: descriptor.enumerable });
			return {
				getValue: function() {
					return currentValue;
				},
				setValue: function(value) {
					currentValue = "" + value;
				},
				stopTracking: function() {
					node._valueTracker = null;
					delete node[valueField];
				}
			};
		}
	}
	function track(node) {
		if (!node._valueTracker) {
			var valueField = isCheckable(node) ? "checked" : "value";
			node._valueTracker = trackValueOnNode(node, valueField, "" + node[valueField]);
		}
	}
	function updateValueIfChanged(node) {
		if (!node) return !1;
		var tracker = node._valueTracker;
		if (!tracker) return !0;
		var lastValue = tracker.getValue();
		var value = "";
		node && (value = isCheckable(node) ? node.checked ? "true" : "false" : node.value);
		node = value;
		return node !== lastValue ? (tracker.setValue(node), !0) : !1;
	}
	var escapeSelectorAttributeValueInsideDoubleQuotesRegex = /[\n"\\]/g;
	function escapeSelectorAttributeValueInsideDoubleQuotes(value) {
		return value.replace(escapeSelectorAttributeValueInsideDoubleQuotesRegex, function(ch) {
			return "\\" + ch.charCodeAt(0).toString(16) + " ";
		});
	}
	function updateInput(element, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name) {
		element.name = "";
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type ? element.type = type : element.removeAttribute("type");
		if (null != value) if ("number" === type) {
			if (0 === value && "" === element.value || element.value != value) element.value = "" + getToStringValue(value);
		} else element.value !== "" + getToStringValue(value) && (element.value = "" + getToStringValue(value));
		else "submit" !== type && "reset" !== type || element.removeAttribute("value");
		null != value ? "number" === type && element.value == value ? setDefaultValue(element, getToStringValue(element.value)) : setDefaultValue(element, getToStringValue(value)) : null != defaultValue ? setDefaultValue(element, getToStringValue(defaultValue)) : null != lastDefaultValue && element.removeAttribute("value");
		null == checked && null != defaultChecked && (element.defaultChecked = !!defaultChecked);
		null != checked && (element.checked = checked && "function" !== typeof checked && "symbol" !== typeof checked);
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name ? element.name = "" + getToStringValue(name) : element.removeAttribute("name");
	}
	function initInput(element, value, defaultValue, checked, defaultChecked, type, name, isHydrating) {
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type && (element.type = type);
		if (null != value || null != defaultValue) {
			if (!("submit" !== type && "reset" !== type || void 0 !== value && null !== value)) {
				track(element);
				return;
			}
			defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
			value = null != value ? "" + getToStringValue(value) : defaultValue;
			isHydrating || value === element.value || (element.value = value);
			element.defaultValue = value;
		}
		checked = null != checked ? checked : defaultChecked;
		checked = "function" !== typeof checked && "symbol" !== typeof checked && !!checked;
		element.checked = isHydrating ? element.checked : !!checked;
		element.defaultChecked = !!checked;
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name && (element.name = name);
		track(element);
	}
	function setDefaultValue(node, value) {
		node.defaultValue !== "" + value && (node.defaultValue = "" + value);
	}
	function updateOptions(node, multiple, propValue, setDefaultSelected) {
		node = node.options;
		if (multiple) {
			multiple = {};
			for (var i = 0; i < propValue.length; i++) multiple["$" + propValue[i]] = !0;
			for (propValue = 0; propValue < node.length; propValue++) i = multiple.hasOwnProperty("$" + node[propValue].value), node[propValue].selected !== i && (node[propValue].selected = i), i && setDefaultSelected && (node[propValue].defaultSelected = !0);
		} else {
			propValue = "" + getToStringValue(propValue);
			multiple = null;
			for (i = 0; i < node.length; i++) {
				if (node[i].value === propValue) {
					node[i].selected = !0;
					setDefaultSelected && (node[i].defaultSelected = !0);
					return;
				}
				null !== multiple || node[i].disabled || (multiple = node[i]);
			}
			null !== multiple && (multiple.selected = !0);
		}
	}
	function updateTextarea(element, value, defaultValue) {
		if (null != value && (value = "" + getToStringValue(value), value !== element.value && (element.value = value), null == defaultValue)) {
			element.defaultValue !== value && (element.defaultValue = value);
			return;
		}
		element.defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
	}
	function initTextarea(element, value, defaultValue, children) {
		if (null == value) {
			if (null != children) {
				if (null != defaultValue) throw Error(formatProdErrorMessage(92));
				if (isArrayImpl(children)) {
					if (1 < children.length) throw Error(formatProdErrorMessage(93));
					children = children[0];
				}
				defaultValue = children;
			}
			defaultValue ??= "";
			value = defaultValue;
		}
		defaultValue = getToStringValue(value);
		element.defaultValue = defaultValue;
		children = element.textContent;
		children === defaultValue && "" !== children && null !== children && (element.value = children);
		track(element);
	}
	function setTextContent(node, text) {
		if (text) {
			var firstChild = node.firstChild;
			if (firstChild && firstChild === node.lastChild && 3 === firstChild.nodeType) {
				firstChild.nodeValue = text;
				return;
			}
		}
		node.textContent = text;
	}
	var unitlessNumbers = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function setValueForStyle(style, styleName, value) {
		var isCustomProperty = 0 === styleName.indexOf("--");
		null == value || "boolean" === typeof value || "" === value ? isCustomProperty ? style.setProperty(styleName, "") : "float" === styleName ? style.cssFloat = "" : style[styleName] = "" : isCustomProperty ? style.setProperty(styleName, value) : "number" !== typeof value || 0 === value || unitlessNumbers.has(styleName) ? "float" === styleName ? style.cssFloat = value : style[styleName] = ("" + value).trim() : style[styleName] = value + "px";
	}
	function setValueForStyles(node, styles, prevStyles) {
		if (null != styles && "object" !== typeof styles) throw Error(formatProdErrorMessage(62));
		node = node.style;
		if (null != prevStyles) {
			for (var styleName in prevStyles) !prevStyles.hasOwnProperty(styleName) || null != styles && styles.hasOwnProperty(styleName) || (0 === styleName.indexOf("--") ? node.setProperty(styleName, "") : "float" === styleName ? node.cssFloat = "" : node[styleName] = "", viewTransitionMutationContext = !0);
			for (var styleName$16 in styles) styleName = styles[styleName$16], styles.hasOwnProperty(styleName$16) && prevStyles[styleName$16] !== styleName && (setValueForStyle(node, styleName$16, styleName), viewTransitionMutationContext = !0);
		} else for (var styleName$17 in styles) styles.hasOwnProperty(styleName$17) && setValueForStyle(node, styleName$17, styles[styleName$17]);
	}
	function isCustomElement(tagName) {
		if (-1 === tagName.indexOf("-")) return !1;
		switch (tagName) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var aliases = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]);
	var isJavaScriptProtocol = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function sanitizeURL(url) {
		return isJavaScriptProtocol.test("" + url) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : url;
	}
	function noop$1() {}
	var currentReplayingEvent = null;
	function getEventTarget(nativeEvent) {
		nativeEvent = nativeEvent.target || nativeEvent.srcElement || window;
		nativeEvent.correspondingUseElement && (nativeEvent = nativeEvent.correspondingUseElement);
		return 3 === nativeEvent.nodeType ? nativeEvent.parentNode : nativeEvent;
	}
	var restoreTarget = null;
	var restoreQueue = null;
	function restoreStateOfTarget(target) {
		var internalInstance = getInstanceFromNode(target);
		if (internalInstance && (target = internalInstance.stateNode)) {
			var props = target[internalPropsKey] || null;
			a: switch (target = internalInstance.stateNode, internalInstance.type) {
				case "input":
					updateInput(target, props.value, props.defaultValue, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name);
					internalInstance = props.name;
					if ("radio" === props.type && null != internalInstance) {
						for (props = target; props.parentNode;) props = props.parentNode;
						props = props.querySelectorAll("input[name=\"" + escapeSelectorAttributeValueInsideDoubleQuotes("" + internalInstance) + "\"][type=\"radio\"]");
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) {
							var otherNode = props[internalInstance];
							if (otherNode !== target && otherNode.form === target.form) {
								var otherProps = otherNode[internalPropsKey] || null;
								if (!otherProps) throw Error(formatProdErrorMessage(90));
								updateInput(otherNode, otherProps.value, otherProps.defaultValue, otherProps.defaultValue, otherProps.checked, otherProps.defaultChecked, otherProps.type, otherProps.name);
							}
						}
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) otherNode = props[internalInstance], otherNode.form === target.form && updateValueIfChanged(otherNode);
					}
					break a;
				case "textarea":
					updateTextarea(target, props.value, props.defaultValue);
					break a;
				case "select": internalInstance = props.value, null != internalInstance && updateOptions(target, !!props.multiple, internalInstance, !1);
			}
		}
	}
	var isInsideEventHandler = !1;
	function batchedUpdates$1(fn, a, b) {
		if (isInsideEventHandler) return fn(a, b);
		isInsideEventHandler = !0;
		try {
			return fn(a);
		} finally {
			if (isInsideEventHandler = !1, null !== restoreTarget || null !== restoreQueue) {
				if (flushSyncWork$1(), restoreTarget && (a = restoreTarget, fn = restoreQueue, restoreQueue = restoreTarget = null, restoreStateOfTarget(a), fn)) for (a = 0; a < fn.length; a++) restoreStateOfTarget(fn[a]);
			}
		}
	}
	function getListener(inst, registrationName) {
		var stateNode = inst.stateNode;
		if (null === stateNode) return null;
		var props = stateNode[internalPropsKey] || null;
		if (null === props) return null;
		stateNode = props[registrationName];
		a: switch (registrationName) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(props = !props.disabled) || (inst = inst.type, props = !("button" === inst || "input" === inst || "select" === inst || "textarea" === inst));
				inst = !props;
				break a;
			default: inst = !1;
		}
		if (inst) return null;
		if (stateNode && "function" !== typeof stateNode) throw Error(formatProdErrorMessage(231, registrationName, typeof stateNode));
		return stateNode;
	}
	var canUseDOM = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement);
	var passiveBrowserEventsSupported = !1;
	if (canUseDOM) try {
		var options = {};
		Object.defineProperty(options, "passive", { get: function() {
			passiveBrowserEventsSupported = !0;
		} });
		window.addEventListener("test", options, options);
		window.removeEventListener("test", options, options);
	} catch (e) {
		passiveBrowserEventsSupported = !1;
	}
	var root = null;
	var startText = null;
	var fallbackText = null;
	function getData() {
		if (fallbackText) return fallbackText;
		var start, startValue = startText, startLength = startValue.length, end, endValue = "value" in root ? root.value : root.textContent, endLength = endValue.length;
		for (start = 0; start < startLength && startValue[start] === endValue[start]; start++);
		var minEnd = startLength - start;
		for (end = 1; end <= minEnd && startValue[startLength - end] === endValue[endLength - end]; end++);
		return fallbackText = endValue.slice(start, 1 < end ? 1 - end : void 0);
	}
	function getEventCharCode(nativeEvent) {
		var keyCode = nativeEvent.keyCode;
		"charCode" in nativeEvent ? (nativeEvent = nativeEvent.charCode, 0 === nativeEvent && 13 === keyCode && (nativeEvent = 13)) : nativeEvent = keyCode;
		10 === nativeEvent && (nativeEvent = 13);
		return 32 <= nativeEvent || 13 === nativeEvent ? nativeEvent : 0;
	}
	function functionThatReturnsTrue() {
		return !0;
	}
	function functionThatReturnsFalse() {
		return !1;
	}
	function createSyntheticEvent(Interface) {
		function SyntheticBaseEvent(reactName, reactEventType, targetInst, nativeEvent, nativeEventTarget) {
			this._reactName = reactName;
			this._targetInst = targetInst;
			this.type = reactEventType;
			this.nativeEvent = nativeEvent;
			this.target = nativeEventTarget;
			this.currentTarget = null;
			for (var propName in Interface) Interface.hasOwnProperty(propName) && (reactName = Interface[propName], this[propName] = reactName ? reactName(nativeEvent) : nativeEvent[propName]);
			this.isDefaultPrevented = (null != nativeEvent.defaultPrevented ? nativeEvent.defaultPrevented : !1 === nativeEvent.returnValue) ? functionThatReturnsTrue : functionThatReturnsFalse;
			this.isPropagationStopped = functionThatReturnsFalse;
			return this;
		}
		assign(SyntheticBaseEvent.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var event = this.nativeEvent;
				event && (event.preventDefault ? event.preventDefault() : "unknown" !== typeof event.returnValue && (event.returnValue = !1), this.isDefaultPrevented = functionThatReturnsTrue);
			},
			stopPropagation: function() {
				var event = this.nativeEvent;
				event && (event.stopPropagation ? event.stopPropagation() : "unknown" !== typeof event.cancelBubble && (event.cancelBubble = !0), this.isPropagationStopped = functionThatReturnsTrue);
			},
			persist: function() {},
			isPersistent: functionThatReturnsTrue
		});
		return SyntheticBaseEvent;
	}
	var EventInterface = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(event) {
			return event.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	};
	var SyntheticEvent = createSyntheticEvent(EventInterface);
	var UIEventInterface = assign({}, EventInterface, {
		view: 0,
		detail: 0
	});
	var SyntheticUIEvent = createSyntheticEvent(UIEventInterface);
	var lastMovementX;
	var lastMovementY;
	var lastMouseEvent;
	var MouseEventInterface = assign({}, UIEventInterface, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: getEventModifierState,
		button: 0,
		buttons: 0,
		relatedTarget: function(event) {
			return void 0 === event.relatedTarget ? event.fromElement === event.srcElement ? event.toElement : event.fromElement : event.relatedTarget;
		},
		movementX: function(event) {
			if ("movementX" in event) return event.movementX;
			event !== lastMouseEvent && (lastMouseEvent && "mousemove" === event.type ? (lastMovementX = event.screenX - lastMouseEvent.screenX, lastMovementY = event.screenY - lastMouseEvent.screenY) : lastMovementY = lastMovementX = 0, lastMouseEvent = event);
			return lastMovementX;
		},
		movementY: function(event) {
			return "movementY" in event ? event.movementY : lastMovementY;
		}
	});
	var SyntheticMouseEvent = createSyntheticEvent(MouseEventInterface);
	var SyntheticDragEvent = createSyntheticEvent(assign({}, MouseEventInterface, { dataTransfer: 0 }));
	var SyntheticFocusEvent = createSyntheticEvent(assign({}, UIEventInterface, { relatedTarget: 0 }));
	var SyntheticAnimationEvent = createSyntheticEvent(assign({}, EventInterface, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticClipboardEvent = createSyntheticEvent(assign({}, EventInterface, { clipboardData: function(event) {
		return "clipboardData" in event ? event.clipboardData : window.clipboardData;
	} }));
	var SyntheticCompositionEvent = createSyntheticEvent(assign({}, EventInterface, { data: 0 }));
	var normalizeKey = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	};
	var translateToKey = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	};
	var modifierKeyToProp = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function modifierStateGetter(keyArg) {
		var nativeEvent = this.nativeEvent;
		return nativeEvent.getModifierState ? nativeEvent.getModifierState(keyArg) : (keyArg = modifierKeyToProp[keyArg]) ? !!nativeEvent[keyArg] : !1;
	}
	function getEventModifierState() {
		return modifierStateGetter;
	}
	var SyntheticKeyboardEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		key: function(nativeEvent) {
			if (nativeEvent.key) {
				var key = normalizeKey[nativeEvent.key] || nativeEvent.key;
				if ("Unidentified" !== key) return key;
			}
			return "keypress" === nativeEvent.type ? (nativeEvent = getEventCharCode(nativeEvent), 13 === nativeEvent ? "Enter" : String.fromCharCode(nativeEvent)) : "keydown" === nativeEvent.type || "keyup" === nativeEvent.type ? translateToKey[nativeEvent.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: getEventModifierState,
		charCode: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : 0;
		},
		keyCode: function(event) {
			return "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		},
		which: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		}
	}));
	var SyntheticPointerEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	}));
	var SyntheticSubmitEvent = createSyntheticEvent(assign({}, EventInterface, { submitter: 0 }));
	var SyntheticTouchEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: getEventModifierState
	}));
	var SyntheticTransitionEvent = createSyntheticEvent(assign({}, EventInterface, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticWheelEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		deltaX: function(event) {
			return "deltaX" in event ? event.deltaX : "wheelDeltaX" in event ? -event.wheelDeltaX : 0;
		},
		deltaY: function(event) {
			return "deltaY" in event ? event.deltaY : "wheelDeltaY" in event ? -event.wheelDeltaY : "wheelDelta" in event ? -event.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	}));
	var SyntheticToggleEvent = createSyntheticEvent(assign({}, EventInterface, {
		newState: 0,
		oldState: 0,
		source: 0
	}));
	var END_KEYCODES = [
		9,
		13,
		27,
		32
	];
	var canUseCompositionEvent = canUseDOM && "CompositionEvent" in window;
	var documentMode = null;
	canUseDOM && "documentMode" in document && (documentMode = document.documentMode);
	var canUseTextInputEvent = canUseDOM && "TextEvent" in window && !documentMode;
	var useFallbackCompositionData = canUseDOM && (!canUseCompositionEvent || documentMode && 8 < documentMode && 11 >= documentMode);
	var SPACEBAR_CHAR = String.fromCharCode(32);
	var hasSpaceKeypress = !1;
	function isFallbackCompositionEnd(domEventName, nativeEvent) {
		switch (domEventName) {
			case "keyup": return -1 !== END_KEYCODES.indexOf(nativeEvent.keyCode);
			case "keydown": return 229 !== nativeEvent.keyCode;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function getDataFromCustomEvent(nativeEvent) {
		nativeEvent = nativeEvent.detail;
		return "object" === typeof nativeEvent && "data" in nativeEvent ? nativeEvent.data : null;
	}
	var isComposing = !1;
	function getNativeBeforeInputChars(domEventName, nativeEvent) {
		switch (domEventName) {
			case "compositionend": return getDataFromCustomEvent(nativeEvent);
			case "keypress":
				if (32 !== nativeEvent.which) return null;
				hasSpaceKeypress = !0;
				return SPACEBAR_CHAR;
			case "textInput": return domEventName = nativeEvent.data, domEventName === SPACEBAR_CHAR && hasSpaceKeypress ? null : domEventName;
			default: return null;
		}
	}
	function getFallbackBeforeInputChars(domEventName, nativeEvent) {
		if (isComposing) return "compositionend" === domEventName || !canUseCompositionEvent && isFallbackCompositionEnd(domEventName, nativeEvent) ? (domEventName = getData(), fallbackText = startText = root = null, isComposing = !1, domEventName) : null;
		switch (domEventName) {
			case "paste": return null;
			case "keypress":
				if (!(nativeEvent.ctrlKey || nativeEvent.altKey || nativeEvent.metaKey) || nativeEvent.ctrlKey && nativeEvent.altKey) {
					if (nativeEvent.char && 1 < nativeEvent.char.length) return nativeEvent.char;
					if (nativeEvent.which) return String.fromCharCode(nativeEvent.which);
				}
				return null;
			case "compositionend": return useFallbackCompositionData && "ko" !== nativeEvent.locale ? null : nativeEvent.data;
			default: return null;
		}
	}
	var supportedInputTypes = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function isTextInputElement(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return "input" === nodeName ? !!supportedInputTypes[elem.type] : "textarea" === nodeName ? !0 : !1;
	}
	function createAndAccumulateChangeEvent(dispatchQueue, inst, nativeEvent, target) {
		restoreTarget ? restoreQueue ? restoreQueue.push(target) : restoreQueue = [target] : restoreTarget = target;
		inst = accumulateTwoPhaseListeners(inst, "onChange");
		0 < inst.length && (nativeEvent = new SyntheticEvent("onChange", "change", null, nativeEvent, target), dispatchQueue.push({
			event: nativeEvent,
			listeners: inst
		}));
	}
	var activeElement$1 = null;
	var activeElementInst$1 = null;
	function runEventInBatch(dispatchQueue) {
		processDispatchQueue(dispatchQueue, 0);
	}
	function getInstIfValueChanged(targetInst) {
		if (updateValueIfChanged(getNodeFromInstance(targetInst))) return targetInst;
	}
	function getTargetInstForChangeEvent(domEventName, targetInst) {
		if ("change" === domEventName) return targetInst;
	}
	var isInputEventSupported = !1;
	if (canUseDOM) {
		var JSCompiler_inline_result$jscomp$318;
		if (canUseDOM) {
			var isSupported$jscomp$inline_474 = "oninput" in document;
			if (!isSupported$jscomp$inline_474) {
				var element$jscomp$inline_475 = document.createElement("div");
				element$jscomp$inline_475.setAttribute("oninput", "return;");
				isSupported$jscomp$inline_474 = "function" === typeof element$jscomp$inline_475.oninput;
			}
			JSCompiler_inline_result$jscomp$318 = isSupported$jscomp$inline_474;
		} else JSCompiler_inline_result$jscomp$318 = !1;
		isInputEventSupported = JSCompiler_inline_result$jscomp$318 && (!document.documentMode || 9 < document.documentMode);
	}
	function stopWatchingForValueChange() {
		activeElement$1 && (activeElement$1.detachEvent("onpropertychange", handlePropertyChange), activeElementInst$1 = activeElement$1 = null);
	}
	function handlePropertyChange(nativeEvent) {
		if ("value" === nativeEvent.propertyName && getInstIfValueChanged(activeElementInst$1)) {
			var dispatchQueue = [];
			createAndAccumulateChangeEvent(dispatchQueue, activeElementInst$1, nativeEvent, getEventTarget(nativeEvent));
			batchedUpdates$1(runEventInBatch, dispatchQueue);
		}
	}
	function handleEventsForInputEventPolyfill(domEventName, target, targetInst) {
		"focusin" === domEventName ? (stopWatchingForValueChange(), activeElement$1 = target, activeElementInst$1 = targetInst, activeElement$1.attachEvent("onpropertychange", handlePropertyChange)) : "focusout" === domEventName && stopWatchingForValueChange();
	}
	function getTargetInstForInputEventPolyfill(domEventName) {
		if ("selectionchange" === domEventName || "keyup" === domEventName || "keydown" === domEventName) return getInstIfValueChanged(activeElementInst$1);
	}
	function getTargetInstForClickEvent(domEventName, targetInst) {
		if ("click" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function getTargetInstForInputOrChangeEvent(domEventName, targetInst) {
		if ("input" === domEventName || "change" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function is(x, y) {
		return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
	}
	var objectIs = "function" === typeof Object.is ? Object.is : is;
	function shallowEqual(objA, objB) {
		if (objectIs(objA, objB)) return !0;
		if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB) return !1;
		var keysA = Object.keys(objA), keysB = Object.keys(objB);
		if (keysA.length !== keysB.length) return !1;
		for (keysB = 0; keysB < keysA.length; keysB++) {
			var currentKey = keysA[keysB];
			if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey])) return !1;
		}
		return !0;
	}
	function getActiveElement(doc) {
		doc = doc || ("undefined" !== typeof document ? document : void 0);
		if ("undefined" === typeof doc) return null;
		try {
			return doc.activeElement || doc.body;
		} catch (e$20) {
			return doc.body;
		}
	}
	function getLeafNode(node) {
		for (; node && node.firstChild;) node = node.firstChild;
		return node;
	}
	function getNodeForCharacterOffset(root, offset) {
		var node = getLeafNode(root);
		root = 0;
		for (var nodeEnd; node;) {
			if (3 === node.nodeType) {
				nodeEnd = root + node.textContent.length;
				if (root <= offset && nodeEnd >= offset) return {
					node,
					offset: offset - root
				};
				root = nodeEnd;
			}
			a: {
				for (; node;) {
					if (node.nextSibling) {
						node = node.nextSibling;
						break a;
					}
					node = node.parentNode;
				}
				node = void 0;
			}
			node = getLeafNode(node);
		}
	}
	function containsNode(outerNode, innerNode) {
		return outerNode && innerNode ? outerNode === innerNode ? !0 : outerNode && 3 === outerNode.nodeType ? !1 : innerNode && 3 === innerNode.nodeType ? containsNode(outerNode, innerNode.parentNode) : "contains" in outerNode ? outerNode.contains(innerNode) : outerNode.compareDocumentPosition ? !!(outerNode.compareDocumentPosition(innerNode) & 16) : !1 : !1;
	}
	function getActiveElementDeep(containerInfo) {
		containerInfo = null != containerInfo && null != containerInfo.ownerDocument && null != containerInfo.ownerDocument.defaultView ? containerInfo.ownerDocument.defaultView : window;
		for (var element = getActiveElement(containerInfo.document); element instanceof containerInfo.HTMLIFrameElement;) {
			try {
				var JSCompiler_inline_result = "string" === typeof element.contentWindow.location.href;
			} catch (err) {
				JSCompiler_inline_result = !1;
			}
			if (JSCompiler_inline_result) containerInfo = element.contentWindow;
			else break;
			element = getActiveElement(containerInfo.document);
		}
		return element;
	}
	function hasSelectionCapabilities(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return nodeName && ("input" === nodeName && ("text" === elem.type || "search" === elem.type || "tel" === elem.type || "url" === elem.type || "password" === elem.type) || "textarea" === nodeName || "true" === elem.contentEditable);
	}
	var skipSelectionChangeEvent = canUseDOM && "documentMode" in document && 11 >= document.documentMode;
	var activeElement = null;
	var activeElementInst = null;
	var lastSelection = null;
	var mouseDown = !1;
	function constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget) {
		var doc = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget.document : 9 === nativeEventTarget.nodeType ? nativeEventTarget : nativeEventTarget.ownerDocument;
		mouseDown || null == activeElement || activeElement !== getActiveElement(doc) || (doc = activeElement, "selectionStart" in doc && hasSelectionCapabilities(doc) ? doc = {
			start: doc.selectionStart,
			end: doc.selectionEnd
		} : (doc = (doc.ownerDocument && doc.ownerDocument.defaultView || window).getSelection(), doc = {
			anchorNode: doc.anchorNode,
			anchorOffset: doc.anchorOffset,
			focusNode: doc.focusNode,
			focusOffset: doc.focusOffset
		}), lastSelection && shallowEqual(lastSelection, doc) || (lastSelection = doc, doc = accumulateTwoPhaseListeners(activeElementInst, "onSelect"), 0 < doc.length && (nativeEvent = new SyntheticEvent("onSelect", "select", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
			event: nativeEvent,
			listeners: doc
		}), nativeEvent.target = activeElement)));
	}
	function makePrefixMap(styleProp, eventName) {
		var prefixes = {};
		prefixes[styleProp.toLowerCase()] = eventName.toLowerCase();
		prefixes["Webkit" + styleProp] = "webkit" + eventName;
		prefixes["Moz" + styleProp] = "moz" + eventName;
		return prefixes;
	}
	var vendorPrefixes = {
		animationend: makePrefixMap("Animation", "AnimationEnd"),
		animationiteration: makePrefixMap("Animation", "AnimationIteration"),
		animationstart: makePrefixMap("Animation", "AnimationStart"),
		transitionrun: makePrefixMap("Transition", "TransitionRun"),
		transitionstart: makePrefixMap("Transition", "TransitionStart"),
		transitioncancel: makePrefixMap("Transition", "TransitionCancel"),
		transitionend: makePrefixMap("Transition", "TransitionEnd")
	};
	var prefixedEventNames = {};
	var style = {};
	canUseDOM && (style = document.createElement("div").style, "AnimationEvent" in window || (delete vendorPrefixes.animationend.animation, delete vendorPrefixes.animationiteration.animation, delete vendorPrefixes.animationstart.animation), "TransitionEvent" in window || delete vendorPrefixes.transitionend.transition);
	function getVendorPrefixedEventName(eventName) {
		if (prefixedEventNames[eventName]) return prefixedEventNames[eventName];
		if (!vendorPrefixes[eventName]) return eventName;
		var prefixMap = vendorPrefixes[eventName], styleProp;
		for (styleProp in prefixMap) if (prefixMap.hasOwnProperty(styleProp) && styleProp in style) return prefixedEventNames[eventName] = prefixMap[styleProp];
		return eventName;
	}
	var ANIMATION_END = getVendorPrefixedEventName("animationend");
	var ANIMATION_ITERATION = getVendorPrefixedEventName("animationiteration");
	var ANIMATION_START = getVendorPrefixedEventName("animationstart");
	var TRANSITION_RUN = getVendorPrefixedEventName("transitionrun");
	var TRANSITION_START = getVendorPrefixedEventName("transitionstart");
	var TRANSITION_CANCEL = getVendorPrefixedEventName("transitioncancel");
	var TRANSITION_END = getVendorPrefixedEventName("transitionend");
	var topLevelEventsToReactNames = /* @__PURE__ */ new Map();
	var simpleEventPluginEvents = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	simpleEventPluginEvents.push("scrollEnd");
	function registerSimpleEvent(domEventName, reactName) {
		topLevelEventsToReactNames.set(domEventName, reactName);
		registerTwoPhaseEvent(reactName, [domEventName]);
	}
	var globalClientIdCounter$1 = 0;
	function getViewTransitionName(props, instance) {
		if (null != props.name && "auto" !== props.name) return props.name;
		if (null !== instance.autoName) return instance.autoName;
		props = pendingEffectsRoot.identifierPrefix;
		var globalClientId = globalClientIdCounter$1++;
		props = "_" + props + "t_" + globalClientId.toString(32) + "_";
		return instance.autoName = props;
	}
	function getClassNameByType(classByType) {
		if (null == classByType || "string" === typeof classByType) return classByType;
		var className = null, activeTypes = pendingTransitionTypes;
		if (null !== activeTypes) for (var i = 0; i < activeTypes.length; i++) {
			var match = classByType[activeTypes[i]];
			if (null != match) {
				if ("none" === match) return "none";
				className = null == className ? match : className + (" " + match);
			}
		}
		return null == className ? classByType.default : className;
	}
	function getViewTransitionClassName(defaultClass, eventClass) {
		defaultClass = getClassNameByType(defaultClass);
		eventClass = getClassNameByType(eventClass);
		return null == eventClass ? "auto" === defaultClass ? null : defaultClass : "auto" === eventClass ? null : eventClass;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	var concurrentQueues = [];
	var concurrentQueuesIndex = 0;
	var concurrentlyUpdatedLanes = 0;
	function finishQueueingConcurrentUpdates() {
		for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex;) {
			var fiber = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var queue = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var update = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var lane = concurrentQueues[i];
			concurrentQueues[i++] = null;
			if (null !== queue && null !== update) {
				var pending = queue.pending;
				null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
				queue.pending = update;
			}
			0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
		}
	}
	function enqueueUpdate$1(fiber, queue, update, lane) {
		concurrentQueues[concurrentQueuesIndex++] = fiber;
		concurrentQueues[concurrentQueuesIndex++] = queue;
		concurrentQueues[concurrentQueuesIndex++] = update;
		concurrentQueues[concurrentQueuesIndex++] = lane;
		concurrentlyUpdatedLanes |= lane;
		fiber.lanes |= lane;
		fiber = fiber.alternate;
		null !== fiber && (fiber.lanes |= lane);
	}
	function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
		enqueueUpdate$1(fiber, queue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function enqueueConcurrentRenderForLane(fiber, lane) {
		enqueueUpdate$1(fiber, null, null, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
		sourceFiber.lanes |= lane;
		var alternate = sourceFiber.alternate;
		null !== alternate && (alternate.lanes |= lane);
		for (var isHidden = !1, parent = sourceFiber.return; null !== parent;) parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = !0)), sourceFiber = parent, parent = parent.return;
		return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
	}
	function getRootForUpdatedFiber(sourceFiber) {
		if (50 < nestedUpdateCount) throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
		for (var parent = sourceFiber.return; null !== parent;) sourceFiber = parent, parent = sourceFiber.return;
		return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
	}
	var emptyContextObject = {};
	function FiberNode(tag, pendingProps, key, mode) {
		this.tag = tag;
		this.key = key;
		this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
		this.index = 0;
		this.refCleanup = this.ref = null;
		this.pendingProps = pendingProps;
		this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
		this.mode = mode;
		this.subtreeFlags = this.flags = 0;
		this.deletions = null;
		this.childLanes = this.lanes = 0;
		this.alternate = null;
	}
	function createFiberImplClass(tag, pendingProps, key, mode) {
		return new FiberNode(tag, pendingProps, key, mode);
	}
	function shouldConstruct(Component) {
		Component = Component.prototype;
		return !(!Component || !Component.isReactComponent);
	}
	function createWorkInProgress(current, pendingProps) {
		var workInProgress = current.alternate;
		null === workInProgress ? (workInProgress = createFiberImplClass(current.tag, pendingProps, current.key, current.mode), workInProgress.elementType = current.elementType, workInProgress.type = current.type, workInProgress.stateNode = current.stateNode, workInProgress.alternate = current, current.alternate = workInProgress) : (workInProgress.pendingProps = pendingProps, workInProgress.type = current.type, workInProgress.flags = 0, workInProgress.subtreeFlags = 0, workInProgress.deletions = null);
		workInProgress.flags = current.flags & 0x47f00000;
		workInProgress.childLanes = current.childLanes;
		workInProgress.lanes = current.lanes;
		workInProgress.child = current.child;
		workInProgress.memoizedProps = current.memoizedProps;
		workInProgress.memoizedState = current.memoizedState;
		workInProgress.updateQueue = current.updateQueue;
		pendingProps = current.dependencies;
		workInProgress.dependencies = null === pendingProps ? null : {
			lanes: pendingProps.lanes,
			firstContext: pendingProps.firstContext
		};
		workInProgress.sibling = current.sibling;
		workInProgress.index = current.index;
		workInProgress.ref = current.ref;
		workInProgress.refCleanup = current.refCleanup;
		return workInProgress;
	}
	function resetWorkInProgress(workInProgress, renderLanes) {
		workInProgress.flags &= 0x47f00002;
		var current = workInProgress.alternate;
		null === current ? (workInProgress.childLanes = 0, workInProgress.lanes = renderLanes, workInProgress.child = null, workInProgress.subtreeFlags = 0, workInProgress.memoizedProps = null, workInProgress.memoizedState = null, workInProgress.updateQueue = null, workInProgress.dependencies = null, workInProgress.stateNode = null) : (workInProgress.childLanes = current.childLanes, workInProgress.lanes = current.lanes, workInProgress.child = current.child, workInProgress.subtreeFlags = 0, workInProgress.deletions = null, workInProgress.memoizedProps = current.memoizedProps, workInProgress.memoizedState = current.memoizedState, workInProgress.updateQueue = current.updateQueue, workInProgress.type = current.type, renderLanes = current.dependencies, workInProgress.dependencies = null === renderLanes ? null : {
			lanes: renderLanes.lanes,
			firstContext: renderLanes.firstContext
		});
		return workInProgress;
	}
	function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
		var fiberTag = 0;
		owner = type;
		if ("function" === typeof owner) shouldConstruct(owner) && (fiberTag = 1);
		else if ("string" === typeof owner) fiberTag = isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : "html" === type || "head" === type || "body" === type ? 27 : 5;
		else a: switch (owner) {
			case REACT_ACTIVITY_TYPE: return type = createFiberImplClass(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
			case REACT_FRAGMENT_TYPE: return createFiberFromFragment(pendingProps.children, mode, lanes, key);
			case REACT_STRICT_MODE_TYPE:
				fiberTag = 8;
				mode |= 24;
				break;
			case REACT_PROFILER_TYPE: return type = createFiberImplClass(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_TYPE: return type = createFiberImplClass(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_LIST_TYPE: return type = createFiberImplClass(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
			case REACT_LEGACY_HIDDEN_TYPE:
			case REACT_VIEW_TRANSITION_TYPE: return type = mode | 32, type = createFiberImplClass(30, pendingProps, key, type), type.elementType = REACT_VIEW_TRANSITION_TYPE, type.lanes = lanes, type.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, type;
			default:
				if ("object" === typeof owner && null !== owner) switch (owner.$$typeof) {
					case REACT_CONTEXT_TYPE:
						fiberTag = 10;
						break a;
					case REACT_CONSUMER_TYPE:
						fiberTag = 9;
						break a;
					case REACT_FORWARD_REF_TYPE:
						fiberTag = 11;
						break a;
					case REACT_MEMO_TYPE:
						fiberTag = 14;
						break a;
					case REACT_LAZY_TYPE:
						fiberTag = 16;
						owner = null;
						break a;
				}
				fiberTag = 29;
				pendingProps = Error(formatProdErrorMessage(130, null === type ? "null" : typeof type, ""));
				owner = null;
		}
		key = createFiberImplClass(fiberTag, pendingProps, key, mode);
		key.elementType = type;
		key.type = owner;
		key.lanes = lanes;
		return key;
	}
	function createFiberFromFragment(elements, mode, lanes, key) {
		elements = createFiberImplClass(7, elements, key, mode);
		elements.lanes = lanes;
		return elements;
	}
	function createFiberFromText(content, mode, lanes) {
		content = createFiberImplClass(6, content, null, mode);
		content.lanes = lanes;
		return content;
	}
	function createFiberFromDehydratedFragment(dehydratedNode) {
		var fiber = createFiberImplClass(18, null, null, 0);
		fiber.stateNode = dehydratedNode;
		return fiber;
	}
	function createFiberFromPortal(portal, mode, lanes) {
		mode = createFiberImplClass(4, null !== portal.children ? portal.children : [], portal.key, mode);
		mode.lanes = lanes;
		mode.stateNode = {
			containerInfo: portal.containerInfo,
			pendingChildren: null,
			implementation: portal.implementation
		};
		return mode;
	}
	var CapturedStacks = /* @__PURE__ */ new WeakMap();
	function createCapturedValueAtFiber(value, source) {
		if ("object" === typeof value && null !== value) {
			var existing = CapturedStacks.get(value);
			if (void 0 !== existing) return existing;
			source = {
				value,
				source,
				stack: getStackByFiberInDevAndProd(source)
			};
			CapturedStacks.set(value, source);
			return source;
		}
		return {
			value,
			source,
			stack: getStackByFiberInDevAndProd(source)
		};
	}
	var forkStack = [];
	var forkStackIndex = 0;
	var treeForkProvider = null;
	var treeForkCount = 0;
	var idStack = [];
	var idStackIndex = 0;
	var treeContextProvider = null;
	var treeContextId = 1;
	var treeContextOverflow = "";
	function pushTreeFork(workInProgress, totalChildren) {
		forkStack[forkStackIndex++] = treeForkCount;
		forkStack[forkStackIndex++] = treeForkProvider;
		treeForkProvider = workInProgress;
		treeForkCount = totalChildren;
	}
	function pushTreeId(workInProgress, totalChildren, index) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextProvider = workInProgress;
		var baseIdWithLeadingBit = treeContextId;
		workInProgress = treeContextOverflow;
		var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
		baseIdWithLeadingBit &= ~(1 << baseLength);
		index += 1;
		var length = 32 - clz32(totalChildren) + baseLength;
		if (30 < length) {
			var numberOfOverflowBits = baseLength - baseLength % 5;
			length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
			baseIdWithLeadingBit >>= numberOfOverflowBits;
			baseLength -= numberOfOverflowBits;
			treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index << baseLength | baseIdWithLeadingBit;
			treeContextOverflow = length + workInProgress;
		} else treeContextId = 1 << length | index << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress;
	}
	function pushMaterializedTreeId(workInProgress) {
		null !== workInProgress.return && (pushTreeFork(workInProgress, 1), pushTreeId(workInProgress, 1, 0));
	}
	function popTreeContext(workInProgress) {
		for (; workInProgress === treeForkProvider;) treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
		for (; workInProgress === treeContextProvider;) treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
	}
	function restoreSuspendedTreeContext(workInProgress, suspendedContext) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextId = suspendedContext.id;
		treeContextOverflow = suspendedContext.overflow;
		treeContextProvider = workInProgress;
	}
	var hydrationParentFiber = null;
	var nextHydratableInstance = null;
	var isHydrating = !1;
	var hydrationErrors = null;
	var rootOrSingletonContext = !1;
	var HydrationMismatchException = Error(formatProdErrorMessage(519));
	function throwOnHydrationMismatch(fiber) {
		queueHydrationError(createCapturedValueAtFiber(Error(formatProdErrorMessage(418, 1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML", "")), fiber));
		throw HydrationMismatchException;
	}
	function prepareToHydrateHostInstance(fiber) {
		var instance = fiber.stateNode, type = fiber.type, props = fiber.memoizedProps;
		instance[internalInstanceKey] = fiber;
		instance[internalPropsKey] = props;
		switch (type) {
			case "dialog":
				listenToNonDelegatedEvent("cancel", instance);
				listenToNonDelegatedEvent("close", instance);
				break;
			case "iframe":
			case "object":
			case "embed":
				listenToNonDelegatedEvent("load", instance);
				break;
			case "video":
			case "audio":
				for (type = 0; type < mediaEventTypes.length; type++) listenToNonDelegatedEvent(mediaEventTypes[type], instance);
				break;
			case "source":
				listenToNonDelegatedEvent("error", instance);
				break;
			case "img":
			case "image":
			case "link":
				listenToNonDelegatedEvent("error", instance);
				listenToNonDelegatedEvent("load", instance);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", instance);
				break;
			case "input":
				listenToNonDelegatedEvent("invalid", instance);
				initInput(instance, props.value, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name, !0);
				break;
			case "select":
				listenToNonDelegatedEvent("invalid", instance);
				break;
			case "textarea": listenToNonDelegatedEvent("invalid", instance), initTextarea(instance, props.value, props.defaultValue, props.children);
		}
		type = props.children;
		"string" !== typeof type && "number" !== typeof type && "bigint" !== typeof type || instance.textContent === "" + type || !0 === props.suppressHydrationWarning || checkForUnmatchedText(instance.textContent, type) ? (null != props.popover && (listenToNonDelegatedEvent("beforetoggle", instance), listenToNonDelegatedEvent("toggle", instance)), null != props.onScroll && listenToNonDelegatedEvent("scroll", instance), null != props.onScrollEnd && listenToNonDelegatedEvent("scrollend", instance), null != props.onClick && (instance.onclick = noop$1), instance = !0) : instance = !1;
		instance || throwOnHydrationMismatch(fiber, !0);
	}
	function popToNextHostParent(fiber) {
		for (hydrationParentFiber = fiber.return; hydrationParentFiber;) switch (hydrationParentFiber.tag) {
			case 5:
			case 31:
			case 13:
				rootOrSingletonContext = !1;
				return;
			case 27:
			case 3:
				rootOrSingletonContext = !0;
				return;
			default: hydrationParentFiber = hydrationParentFiber.return;
		}
	}
	function popHydrationState(fiber) {
		if (fiber !== hydrationParentFiber) return !1;
		if (!isHydrating) return popToNextHostParent(fiber), isHydrating = !0, !1;
		var tag = fiber.tag, JSCompiler_temp;
		if (JSCompiler_temp = 3 !== tag && 27 !== tag) {
			if (JSCompiler_temp = 5 === tag) JSCompiler_temp = fiber.type, JSCompiler_temp = !("form" !== JSCompiler_temp && "button" !== JSCompiler_temp) || shouldSetTextContent(fiber.type, fiber.memoizedProps);
			JSCompiler_temp = !JSCompiler_temp;
		}
		JSCompiler_temp && nextHydratableInstance && throwOnHydrationMismatch(fiber);
		popToNextHostParent(fiber);
		if (13 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else if (31 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else 27 === tag ? (tag = nextHydratableInstance, isSingletonScope(fiber.type) ? (fiber = previousHydratableOnEnteringScopedSingleton, previousHydratableOnEnteringScopedSingleton = null, nextHydratableInstance = fiber) : nextHydratableInstance = tag) : nextHydratableInstance = hydrationParentFiber ? getNextHydratable(fiber.stateNode.nextSibling) : null;
		return !0;
	}
	function resetHydrationState() {
		nextHydratableInstance = hydrationParentFiber = null;
		isHydrating = !1;
	}
	function upgradeHydrationErrorsToRecoverable() {
		var queuedErrors = hydrationErrors;
		null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, queuedErrors), hydrationErrors = null);
		return queuedErrors;
	}
	function queueHydrationError(error) {
		null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
	}
	var valueCursor = createCursor(null);
	var currentlyRenderingFiber$1 = null;
	var lastContextDependency = null;
	function pushProvider(providerFiber, context, nextValue) {
		push(valueCursor, context._currentValue);
		context._currentValue = nextValue;
	}
	function popProvider(context) {
		context._currentValue = valueCursor.current;
		pop(valueCursor);
	}
	function scheduleContextWorkOnParentPath(parent, renderLanes, propagationRoot) {
		for (; null !== parent;) {
			var alternate = parent.alternate;
			(parent.childLanes & renderLanes) !== renderLanes ? (parent.childLanes |= renderLanes, null !== alternate && (alternate.childLanes |= renderLanes)) : null !== alternate && (alternate.childLanes & renderLanes) !== renderLanes && (alternate.childLanes |= renderLanes);
			if (parent === propagationRoot) break;
			parent = parent.return;
		}
	}
	function propagateContextChanges(workInProgress, contexts, renderLanes, forcePropagateEntireTree) {
		var fiber = workInProgress.child;
		null !== fiber && (fiber.return = workInProgress);
		for (; null !== fiber;) {
			var list = fiber.dependencies;
			if (null !== list) {
				var nextFiber = fiber.child;
				list = list.firstContext;
				a: for (; null !== list;) {
					var dependency = list;
					list = fiber;
					for (var i = 0; i < contexts.length; i++) if (dependency.context === contexts[i]) {
						list.lanes |= renderLanes;
						dependency = list.alternate;
						null !== dependency && (dependency.lanes |= renderLanes);
						scheduleContextWorkOnParentPath(list.return, renderLanes, workInProgress);
						forcePropagateEntireTree || (nextFiber = null);
						break a;
					}
					list = dependency.next;
				}
			} else if (18 === fiber.tag) {
				nextFiber = fiber.return;
				if (null === nextFiber) throw Error(formatProdErrorMessage(341));
				nextFiber.lanes |= renderLanes;
				list = nextFiber.alternate;
				null !== list && (list.lanes |= renderLanes);
				scheduleContextWorkOnParentPath(nextFiber, renderLanes, workInProgress);
				nextFiber = null;
			} else 13 === fiber.tag && null !== fiber.memoizedState && null === fiber.memoizedState.dehydrated ? (fiber.lanes |= renderLanes, nextFiber = fiber.alternate, null !== nextFiber && (nextFiber.lanes |= renderLanes), scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress), nextFiber = fiber.child, nextFiber = null !== nextFiber ? nextFiber.sibling : null) : nextFiber = fiber.child;
			if (null !== nextFiber) nextFiber.return = fiber;
			else for (nextFiber = fiber; null !== nextFiber;) {
				if (nextFiber === workInProgress) {
					nextFiber = null;
					break;
				}
				fiber = nextFiber.sibling;
				if (null !== fiber) {
					fiber.return = nextFiber.return;
					nextFiber = fiber;
					break;
				}
				nextFiber = nextFiber.return;
			}
			fiber = nextFiber;
		}
	}
	function propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree) {
		current = null;
		for (var parent = workInProgress, isInsidePropagationBailout = !1; null !== parent;) {
			if (!isInsidePropagationBailout) {
				if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = !0;
				else if (0 !== (parent.flags & 262144)) break;
			}
			if (10 === parent.tag) {
				var currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent = currentParent.memoizedProps;
				if (null !== currentParent) {
					var context = parent.type;
					objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
				}
			} else if (parent === hostTransitionProviderCursor.current) {
				currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
			}
			parent = parent.return;
		}
		null !== current && propagateContextChanges(workInProgress, current, renderLanes, forcePropagateEntireTree);
		workInProgress.flags |= 262144;
		return null !== current;
	}
	function checkIfContextChanged(currentDependencies) {
		for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies;) {
			if (!objectIs(currentDependencies.context._currentValue, currentDependencies.memoizedValue)) return !0;
			currentDependencies = currentDependencies.next;
		}
		return !1;
	}
	function prepareToReadContext(workInProgress) {
		currentlyRenderingFiber$1 = workInProgress;
		lastContextDependency = null;
		workInProgress = workInProgress.dependencies;
		null !== workInProgress && (workInProgress.firstContext = null);
	}
	function readContext(context) {
		return readContextForConsumer(currentlyRenderingFiber$1, context);
	}
	function readContextDuringReconciliation(consumer, context) {
		null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
		return readContextForConsumer(consumer, context);
	}
	function readContextForConsumer(consumer, context) {
		var value = context._currentValue;
		context = {
			context,
			memoizedValue: value,
			next: null
		};
		if (null === lastContextDependency) {
			if (null === consumer) throw Error(formatProdErrorMessage(308));
			lastContextDependency = context;
			consumer.dependencies = {
				lanes: 0,
				firstContext: context
			};
			consumer.flags |= 524288;
		} else lastContextDependency = lastContextDependency.next = context;
		return value;
	}
	var AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
		var listeners = [], signal = this.signal = {
			aborted: !1,
			addEventListener: function(type, listener) {
				listeners.push(listener);
			}
		};
		this.abort = function() {
			signal.aborted = !0;
			listeners.forEach(function(listener) {
				return listener();
			});
		};
	};
	var scheduleCallback$2 = Scheduler.unstable_scheduleCallback;
	var NormalPriority = Scheduler.unstable_NormalPriority;
	var CacheContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function createCache() {
		return {
			controller: new AbortControllerLocal(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function releaseCache(cache) {
		cache.refCount--;
		0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
			cache.controller.abort();
		});
	}
	function queueTransitionTypes(root, transitionTypes) {
		if (0 !== (root.pendingLanes & 4194048)) {
			var queued = root.transitionTypes;
			null === queued && (queued = root.transitionTypes = []);
			for (root = 0; root < transitionTypes.length; root++) {
				var transitionType = transitionTypes[root];
				-1 === queued.indexOf(transitionType) && queued.push(transitionType);
			}
		}
	}
	var entangledTransitionTypes = null;
	function claimQueuedTransitionTypes(root) {
		var claimed = root.transitionTypes;
		root.transitionTypes = null;
		return claimed;
	}
	var currentEntangledListeners = null;
	var currentEntangledPendingCount = 0;
	var currentEntangledLane = 0;
	var currentEntangledActionThenable = null;
	function entangleAsyncAction(transition, thenable) {
		if (null === currentEntangledListeners) {
			var entangledListeners = currentEntangledListeners = [];
			currentEntangledPendingCount = 0;
			currentEntangledLane = requestTransitionLane();
			currentEntangledActionThenable = {
				status: "pending",
				value: void 0,
				then: function(resolve) {
					entangledListeners.push(resolve);
				}
			};
		}
		currentEntangledPendingCount++;
		thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
		return thenable;
	}
	function pingEngtangledActionScope() {
		if (0 === --currentEntangledPendingCount && (entangledTransitionTypes = null, null !== currentEntangledListeners)) {
			null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
			var listeners = currentEntangledListeners;
			currentEntangledListeners = null;
			currentEntangledLane = 0;
			currentEntangledActionThenable = null;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])();
		}
	}
	function chainThenableValue(thenable, result) {
		var listeners = [], thenableWithOverride = {
			status: "pending",
			value: null,
			reason: null,
			then: function(resolve) {
				listeners.push(resolve);
			}
		};
		thenable.then(function() {
			thenableWithOverride.status = "fulfilled";
			thenableWithOverride.value = result;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])(result);
		}, function(error) {
			thenableWithOverride.status = "rejected";
			thenableWithOverride.reason = error;
			for (error = 0; error < listeners.length; error++) (0, listeners[error])(void 0);
		});
		return thenableWithOverride;
	}
	var prevOnStartTransitionFinish = ReactSharedInternals.S;
	ReactSharedInternals.S = function(transition, returnValue) {
		globalMostRecentTransitionTime = now();
		"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
		if (null !== entangledTransitionTypes) for (var root$28 = firstScheduledRoot; null !== root$28;) queueTransitionTypes(root$28, entangledTransitionTypes), root$28 = root$28.next;
		root$28 = transition.types;
		if (null !== root$28) {
			for (var root$29 = firstScheduledRoot; null !== root$29;) queueTransitionTypes(root$29, root$28), root$29 = root$29.next;
			if (0 !== currentEntangledLane) {
				root$29 = entangledTransitionTypes;
				null === root$29 && (root$29 = entangledTransitionTypes = []);
				for (var i = 0; i < root$28.length; i++) {
					var transitionType = root$28[i];
					-1 === root$29.indexOf(transitionType) && root$29.push(transitionType);
				}
			}
		}
		null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
	};
	var resumedCache = createCursor(null);
	function peekCacheFromPool() {
		var cacheResumedFromPreviousRender = resumedCache.current;
		return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
	}
	function pushTransition(offscreenWorkInProgress, prevCachePool) {
		null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
	}
	function getSuspendedCache() {
		var cacheFromPool = peekCacheFromPool();
		return null === cacheFromPool ? null : {
			parent: CacheContext._currentValue,
			pool: cacheFromPool
		};
	}
	var SuspenseException = Error(formatProdErrorMessage(460));
	var SuspenseyCommitException = Error(formatProdErrorMessage(474));
	var SuspenseActionException = Error(formatProdErrorMessage(542));
	var noopSuspenseyCommitThenable = { then: function() {} };
	function isThenableResolved(thenable) {
		thenable = thenable.status;
		return "fulfilled" === thenable || "rejected" === thenable;
	}
	function trackUsedThenable(thenableState, thenable, index) {
		index = thenableState[index];
		void 0 === index ? thenableState.push(thenable) : index !== thenable && (thenable.then(noop$1, noop$1), thenable = index);
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected":
				thenableState = thenable.reason;
				checkIfUseWrappedInAsyncCatch(thenableState);
				if (void 0 === thenableState && !("reason" in thenable)) throw Error(formatProdErrorMessage(600));
				throw thenableState;
			default:
				if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
				else {
					thenableState = workInProgressRoot;
					if (null !== thenableState && 100 < thenableState.shellSuspendCounter) throw Error(formatProdErrorMessage(482));
					thenableState = thenable;
					thenableState.status = "pending";
					thenableState.then(function(fulfilledValue) {
						if ("pending" === thenable.status) {
							var fulfilledThenable = thenable;
							fulfilledThenable.status = "fulfilled";
							fulfilledThenable.value = fulfilledValue;
						}
					}, function(error) {
						if ("pending" === thenable.status) {
							var rejectedThenable = thenable;
							rejectedThenable.status = "rejected";
							rejectedThenable.reason = error;
						}
					});
				}
				switch (thenable.status) {
					case "fulfilled": return thenable.value;
					case "rejected": throw thenableState = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState), thenableState;
				}
				suspendedThenable = thenable;
				throw SuspenseException;
		}
	}
	function resolveLazy(lazyType) {
		try {
			return (0, lazyType._init)(lazyType._payload);
		} catch (x) {
			if (null !== x && "object" === typeof x && "function" === typeof x.then) throw suspendedThenable = x, SuspenseException;
			throw x;
		}
	}
	var suspendedThenable = null;
	function getSuspendedThenable() {
		if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
		var thenable = suspendedThenable;
		suspendedThenable = null;
		return thenable;
	}
	function checkIfUseWrappedInAsyncCatch(rejectedReason) {
		if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) throw Error(formatProdErrorMessage(483));
	}
	var thenableState$1 = null;
	var thenableIndexCounter$1 = 0;
	function unwrapThenable(thenable) {
		var index = thenableIndexCounter$1;
		thenableIndexCounter$1 += 1;
		null === thenableState$1 && (thenableState$1 = []);
		return trackUsedThenable(thenableState$1, thenable, index);
	}
	function coerceRef(workInProgress, element) {
		element = element.props.ref;
		workInProgress.ref = void 0 !== element ? element : null;
	}
	function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
		if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE) throw Error(formatProdErrorMessage(525));
		returnFiber = Object.prototype.toString.call(newChild);
		throw Error(formatProdErrorMessage(31, "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber));
	}
	function createChildReconciler(shouldTrackSideEffects) {
		function deleteChild(returnFiber, childToDelete) {
			if (shouldTrackSideEffects) {
				var deletions = returnFiber.deletions;
				null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
			}
		}
		function deleteRemainingChildren(returnFiber, currentFirstChild) {
			if (!shouldTrackSideEffects) return null;
			for (; null !== currentFirstChild;) deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return null;
		}
		function mapRemainingChildren(currentFirstChild) {
			for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild;) null === currentFirstChild.key ? existingChildren.set(currentFirstChild.index, currentFirstChild) : existingChildren.set(currentFirstChild.key, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return existingChildren;
		}
		function useFiber(fiber, pendingProps) {
			fiber = createWorkInProgress(fiber, pendingProps);
			fiber.index = 0;
			fiber.sibling = null;
			return fiber;
		}
		function placeChild(newFiber, lastPlacedIndex, newIndex) {
			newFiber.index = newIndex;
			if (!shouldTrackSideEffects) return newFiber.flags |= 1048576, lastPlacedIndex;
			newIndex = newFiber.alternate;
			if (null !== newIndex) return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 2, lastPlacedIndex) : newIndex;
			newFiber.flags |= 0x8000002;
			return lastPlacedIndex;
		}
		function placeSingleChild(newFiber) {
			shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 0x8000002);
			return newFiber;
		}
		function updateTextNode(returnFiber, current, textContent, lanes) {
			if (null === current || 6 !== current.tag) return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, textContent);
			current.return = returnFiber;
			return current;
		}
		function updateElement(returnFiber, current, element, lanes) {
			var elementType = element.type;
			if (elementType === REACT_FRAGMENT_TYPE) return returnFiber = updateFragment(returnFiber, current, element.props.children, lanes, element.key), coerceRef(returnFiber, element), returnFiber;
			if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type)) return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
			current = createFiberFromTypeAndProps(element.type, element.key, element.props, null, returnFiber.mode, lanes);
			coerceRef(current, element);
			current.return = returnFiber;
			return current;
		}
		function updatePortal(returnFiber, current, portal, lanes) {
			if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation) return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, portal.children || []);
			current.return = returnFiber;
			return current;
		}
		function updateFragment(returnFiber, current, fragment, lanes, key) {
			if (null === current || 7 !== current.tag) return current = createFiberFromFragment(fragment, returnFiber.mode, lanes, key), current.return = returnFiber, current;
			current = useFiber(current, fragment);
			current.return = returnFiber;
			return current;
		}
		function createChild(returnFiber, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return newChild = createFiberFromText("" + newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
					case REACT_PORTAL_TYPE: return newChild = createFiberFromPortal(newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return newChild = createFiberFromFragment(newChild, returnFiber.mode, lanes, null), newChild.return = returnFiber, newChild;
				if ("function" === typeof newChild.then) return createChild(returnFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return createChild(returnFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateSlot(returnFiber, oldFiber, newChild, lanes) {
			var key = null !== oldFiber ? oldFiber.key : null;
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_PORTAL_TYPE: return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateSlot(returnFiber, oldFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
					case REACT_PORTAL_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (newIdx === newChildren.length) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; newIdx < newChildren.length; newIdx++) oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(oldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++) nextOldFiber = updateFromMap(oldFiber, returnFiber, newIdx, newChildren[newIdx], lanes), null !== nextOldFiber && (shouldTrackSideEffects && (newFiber = nextOldFiber.alternate, null !== newFiber && oldFiber.delete(null === newFiber.key ? newIdx : newFiber.key)), currentFirstChild = placeChild(nextOldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
			if (null == newChildren) throw Error(formatProdErrorMessage(151));
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (step.done) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; !step.done; newIdx++, step = newChildren.next()) step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next()) step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && (nextOldFiber = step.alternate, null !== nextOldFiber && oldFiber.delete(null === nextOldFiber.key ? newIdx : nextOldFiber.key)), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
			"object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && void 0 === newChild.props.ref && (newChild = newChild.props.children);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE:
						a: {
							for (var key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) {
									key = newChild.type;
									if (key === REACT_FRAGMENT_TYPE) {
										if (7 === currentFirstChild.tag) {
											deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
											lanes = useFiber(currentFirstChild, newChild.props.children);
											coerceRef(lanes, newChild);
											lanes.return = returnFiber;
											returnFiber = lanes;
											break a;
										}
									} else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
										deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
										lanes = useFiber(currentFirstChild, newChild.props);
										coerceRef(lanes, newChild);
										lanes.return = returnFiber;
										returnFiber = lanes;
										break a;
									}
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								} else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(newChild.props.children, returnFiber.mode, lanes, newChild.key), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
						}
						return placeSingleChild(returnFiber);
					case REACT_PORTAL_TYPE:
						a: {
							for (key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
									deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
									lanes = useFiber(currentFirstChild, newChild.children || []);
									lanes.return = returnFiber;
									returnFiber = lanes;
									break a;
								} else {
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								}
								else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
							lanes.return = returnFiber;
							returnFiber = lanes;
						}
						return placeSingleChild(returnFiber);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				}
				if (isArrayImpl(newChild)) return reconcileChildrenArray(returnFiber, currentFirstChild, newChild, lanes);
				if (getIteratorFn(newChild)) {
					key = getIteratorFn(newChild);
					if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
					newChild = key.call(newChild);
					return reconcileChildrenIterator(returnFiber, currentFirstChild, newChild, lanes);
				}
				if ("function" === typeof newChild.then) return reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
		}
		return function(returnFiber, currentFirstChild, newChild, lanes) {
			try {
				thenableIndexCounter$1 = 0;
				var firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				thenableState$1 = null;
				return firstChildFiber;
			} catch (x) {
				if (x === SuspenseException || x === SuspenseActionException) throw x;
				var fiber = createFiberImplClass(29, x, null, returnFiber.mode);
				fiber.lanes = lanes;
				fiber.return = returnFiber;
				return fiber;
			}
		};
	}
	var reconcileChildFibers = createChildReconciler(!0);
	var mountChildFibers = createChildReconciler(!1);
	var hasForceUpdate = !1;
	function initializeUpdateQueue(fiber) {
		fiber.updateQueue = {
			baseState: fiber.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function cloneUpdateQueue(current, workInProgress) {
		current = current.updateQueue;
		workInProgress.updateQueue === current && (workInProgress.updateQueue = {
			baseState: current.baseState,
			firstBaseUpdate: current.firstBaseUpdate,
			lastBaseUpdate: current.lastBaseUpdate,
			shared: current.shared,
			callbacks: null
		});
	}
	function createUpdate(lane) {
		return {
			lane,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function enqueueUpdate(fiber, update, lane) {
		var updateQueue = fiber.updateQueue;
		if (null === updateQueue) return null;
		updateQueue = updateQueue.shared;
		if (0 !== (executionContext & 2)) {
			var pending = updateQueue.pending;
			null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
			updateQueue.pending = update;
			update = getRootForUpdatedFiber(fiber);
			markUpdateLaneFromFiberToRoot(fiber, null, lane);
			return update;
		}
		enqueueUpdate$1(fiber, updateQueue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function entangleTransitions(root, fiber, lane) {
		fiber = fiber.updateQueue;
		if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
			var queueLanes = fiber.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			fiber.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	function enqueueCapturedUpdate(workInProgress, capturedUpdate) {
		var queue = workInProgress.updateQueue, current = workInProgress.alternate;
		if (null !== current && (current = current.updateQueue, queue === current)) {
			var newFirst = null, newLast = null;
			queue = queue.firstBaseUpdate;
			if (null !== queue) {
				do {
					var clone = {
						lane: queue.lane,
						tag: queue.tag,
						payload: queue.payload,
						callback: null,
						next: null
					};
					null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
					queue = queue.next;
				} while (null !== queue);
				null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
			} else newFirst = newLast = capturedUpdate;
			queue = {
				baseState: current.baseState,
				firstBaseUpdate: newFirst,
				lastBaseUpdate: newLast,
				shared: current.shared,
				callbacks: current.callbacks
			};
			workInProgress.updateQueue = queue;
			return;
		}
		workInProgress = queue.lastBaseUpdate;
		null === workInProgress ? queue.firstBaseUpdate = capturedUpdate : workInProgress.next = capturedUpdate;
		queue.lastBaseUpdate = capturedUpdate;
	}
	var didReadFromEntangledAsyncAction = !1;
	function suspendIfUpdateReadFromEntangledAsyncAction() {
		if (didReadFromEntangledAsyncAction) {
			var entangledActionThenable = currentEntangledActionThenable;
			if (null !== entangledActionThenable) throw entangledActionThenable;
		}
	}
	function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes) {
		didReadFromEntangledAsyncAction = !1;
		var queue = workInProgress$jscomp$0.updateQueue;
		hasForceUpdate = !1;
		var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
		if (null !== pendingQueue) {
			queue.shared.pending = null;
			var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
			lastPendingUpdate.next = null;
			null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
			lastBaseUpdate = lastPendingUpdate;
			var current = workInProgress$jscomp$0.alternate;
			null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
		}
		if (null !== firstBaseUpdate) {
			var newState = queue.baseState;
			lastBaseUpdate = 0;
			current = firstPendingUpdate = lastPendingUpdate = null;
			pendingQueue = firstBaseUpdate;
			do {
				var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
				if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = !0);
					null !== current && (current = current.next = {
						lane: 0,
						tag: pendingQueue.tag,
						payload: pendingQueue.payload,
						callback: null,
						next: null
					});
					a: {
						var workInProgress = workInProgress$jscomp$0, update = pendingQueue;
						updateLane = props;
						var instance = instance$jscomp$0;
						switch (update.tag) {
							case 1:
								workInProgress = update.payload;
								if ("function" === typeof workInProgress) {
									newState = workInProgress.call(instance, newState, updateLane);
									break a;
								}
								newState = workInProgress;
								break a;
							case 3: workInProgress.flags = workInProgress.flags & -65537 | 128;
							case 0:
								workInProgress = update.payload;
								updateLane = "function" === typeof workInProgress ? workInProgress.call(instance, newState, updateLane) : workInProgress;
								if (null === updateLane || void 0 === updateLane) break a;
								newState = assign({}, newState, updateLane);
								break a;
							case 2: hasForceUpdate = !0;
						}
					}
					updateLane = pendingQueue.callback;
					null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
				} else isHiddenUpdate = {
					lane: updateLane,
					tag: pendingQueue.tag,
					payload: pendingQueue.payload,
					callback: pendingQueue.callback,
					next: null
				}, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
				pendingQueue = pendingQueue.next;
				if (null === pendingQueue) if (pendingQueue = queue.shared.pending, null === pendingQueue) break;
				else isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
			} while (1);
			null === current && (lastPendingUpdate = newState);
			queue.baseState = lastPendingUpdate;
			queue.firstBaseUpdate = firstPendingUpdate;
			queue.lastBaseUpdate = current;
			null === firstBaseUpdate && (queue.shared.lanes = 0);
			workInProgressRootSkippedLanes |= lastBaseUpdate;
			workInProgress$jscomp$0.lanes = lastBaseUpdate;
			workInProgress$jscomp$0.memoizedState = newState;
		}
	}
	function callCallback(callback, context) {
		if ("function" !== typeof callback) throw Error(formatProdErrorMessage(191, callback));
		callback.call(context);
	}
	function commitCallbacks(updateQueue, context) {
		var callbacks = updateQueue.callbacks;
		if (null !== callbacks) for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++) callCallback(callbacks[updateQueue], context);
	}
	var currentTreeHiddenStackCursor = createCursor(null);
	var prevEntangledRenderLanesCursor = createCursor(0);
	function pushHiddenContext(fiber, context) {
		fiber = entangledRenderLanes;
		push(prevEntangledRenderLanesCursor, fiber);
		push(currentTreeHiddenStackCursor, context);
		entangledRenderLanes = fiber | context.baseLanes;
	}
	function reuseHiddenContextOnStack() {
		push(prevEntangledRenderLanesCursor, entangledRenderLanes);
		push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
	}
	function popHiddenContext() {
		entangledRenderLanes = prevEntangledRenderLanesCursor.current;
		pop(currentTreeHiddenStackCursor);
		pop(prevEntangledRenderLanesCursor);
	}
	var suspenseHandlerStackCursor = createCursor(null);
	var shellBoundary = null;
	function pushPrimaryTreeSuspenseHandler(handler) {
		var current = handler.alternate;
		push(suspenseStackCursor, suspenseStackCursor.current & 1);
		push(suspenseHandlerStackCursor, handler);
		null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
	}
	function pushDehydratedActivitySuspenseHandler(fiber) {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, fiber);
		null === shellBoundary && (shellBoundary = fiber);
	}
	function pushOffscreenSuspenseHandler(fiber) {
		22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
	}
	function reuseSuspenseHandlerOnStack() {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
	}
	function popSuspenseHandler(fiber) {
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
		pop(suspenseStackCursor);
	}
	var suspenseStackCursor = createCursor(0);
	function pushSuspenseListContext(fiber, newContext) {
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
		push(suspenseStackCursor, newContext);
	}
	function popSuspenseListContext(fiber) {
		pop(suspenseStackCursor);
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
	}
	function findFirstSuspended(row) {
		for (var node = row; null !== node;) {
			if (13 === node.tag) {
				var state = node.memoizedState;
				if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state))) return node;
			} else if (19 === node.tag && "independent" !== node.memoizedProps.revealOrder) {
				if (0 !== (node.flags & 128)) return node;
			} else if (null !== node.child) {
				node.child.return = node;
				node = node.child;
				continue;
			}
			if (node === row) break;
			for (; null === node.sibling;) {
				if (null === node.return || node.return === row) return null;
				node = node.return;
			}
			node.sibling.return = node.return;
			node = node.sibling;
		}
		return null;
	}
	var renderLanes = 0;
	var currentlyRenderingFiber = null;
	var currentHook = null;
	var workInProgressHook = null;
	var didScheduleRenderPhaseUpdate = !1;
	var didScheduleRenderPhaseUpdateDuringThisPass = !1;
	var shouldDoubleInvokeUserFnsInHooksDEV = !1;
	var localIdCounter = 0;
	var thenableIndexCounter = 0;
	var thenableState = null;
	var globalClientIdCounter = 0;
	function throwInvalidHookError() {
		throw Error(formatProdErrorMessage(321));
	}
	function areHookInputsEqual(nextDeps, prevDeps) {
		if (null === prevDeps) return !1;
		for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++) if (!objectIs(nextDeps[i], prevDeps[i])) return !1;
		return !0;
	}
	function renderWithHooks(current, workInProgress, Component, props, secondArg, nextRenderLanes) {
		renderLanes = nextRenderLanes;
		currentlyRenderingFiber = workInProgress;
		workInProgress.memoizedState = null;
		workInProgress.updateQueue = null;
		workInProgress.lanes = 0;
		ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		nextRenderLanes = Component(props, secondArg);
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(workInProgress, Component, props, secondArg));
		finishRenderingHooks(current);
		return nextRenderLanes;
	}
	function finishRenderingHooks(current) {
		ReactSharedInternals.H = ContextOnlyDispatcher;
		var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdate = !1;
		thenableIndexCounter = 0;
		thenableState = null;
		if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
		null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = !0));
	}
	function renderWithHooksAgain(workInProgress, Component, props, secondArg) {
		currentlyRenderingFiber = workInProgress;
		var numberOfReRenders = 0;
		do {
			didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
			thenableIndexCounter = 0;
			didScheduleRenderPhaseUpdateDuringThisPass = !1;
			if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
			numberOfReRenders += 1;
			workInProgressHook = currentHook = null;
			if (null != workInProgress.updateQueue) {
				var children = workInProgress.updateQueue;
				children.lastEffect = null;
				children.events = null;
				children.stores = null;
				null != children.memoCache && (children.memoCache.index = 0);
			}
			ReactSharedInternals.H = HooksDispatcherOnRerender;
			children = Component(props, secondArg);
		} while (didScheduleRenderPhaseUpdateDuringThisPass);
		return children;
	}
	function TransitionAwareHostComponent() {
		var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
		maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
		dispatcher = dispatcher.useState()[0];
		(null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
		return maybeThenable;
	}
	function checkDidRenderIdHook() {
		var didRenderIdHook = 0 !== localIdCounter;
		localIdCounter = 0;
		return didRenderIdHook;
	}
	function bailoutHooks(current, workInProgress, lanes) {
		workInProgress.updateQueue = current.updateQueue;
		workInProgress.flags &= -2053;
		current.lanes &= ~lanes;
	}
	function resetHooksOnUnwind(workInProgress) {
		if (didScheduleRenderPhaseUpdate) {
			for (workInProgress = workInProgress.memoizedState; null !== workInProgress;) {
				var queue = workInProgress.queue;
				null !== queue && (queue.pending = null);
				workInProgress = workInProgress.next;
			}
			didScheduleRenderPhaseUpdate = !1;
		}
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdateDuringThisPass = !1;
		thenableIndexCounter = localIdCounter = 0;
		thenableState = null;
	}
	function mountWorkInProgressHook() {
		var hook = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
		return workInProgressHook;
	}
	function updateWorkInProgressHook() {
		if (null === currentHook) {
			var nextCurrentHook = currentlyRenderingFiber.alternate;
			nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
		} else nextCurrentHook = currentHook.next;
		var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
		if (null !== nextWorkInProgressHook) workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
		else {
			if (null === nextCurrentHook) {
				if (null === currentlyRenderingFiber.alternate) throw Error(formatProdErrorMessage(467));
				throw Error(formatProdErrorMessage(310));
			}
			currentHook = nextCurrentHook;
			nextCurrentHook = {
				memoizedState: currentHook.memoizedState,
				baseState: currentHook.baseState,
				baseQueue: currentHook.baseQueue,
				queue: currentHook.queue,
				next: null
			};
			null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
		}
		return workInProgressHook;
	}
	function createFunctionComponentUpdateQueue() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function useThenable(thenable) {
		var index = thenableIndexCounter;
		thenableIndexCounter += 1;
		null === thenableState && (thenableState = []);
		thenable = trackUsedThenable(thenableState, thenable, index);
		index = currentlyRenderingFiber;
		null === (null === workInProgressHook ? index.memoizedState : workInProgressHook.next) && (index = index.alternate, ReactSharedInternals.H = null === index || null === index.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
		return thenable;
	}
	function use(usable) {
		if (null !== usable && "object" === typeof usable) {
			if ("function" === typeof usable.then) return useThenable(usable);
			if (usable.$$typeof === REACT_RECOVERABLE_TYPE) return;
			if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
		}
		throw Error(formatProdErrorMessage(438, String(usable)));
	}
	function useMemoCache(size) {
		var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
		null !== updateQueue && (memoCache = updateQueue.memoCache);
		if (null == memoCache) {
			var current = currentlyRenderingFiber.alternate;
			null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
				data: current.data.map(function(array) {
					return array.slice();
				}),
				index: 0
			})));
		}
		memoCache ??= {
			data: [],
			index: 0
		};
		null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
		updateQueue.memoCache = memoCache;
		updateQueue = memoCache.data[memoCache.index];
		if (void 0 === updateQueue) for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++) updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
		memoCache.index++;
		return updateQueue;
	}
	function basicStateReducer(state, action) {
		return "function" === typeof action ? action(state) : action;
	}
	function updateReducer(reducer) {
		return updateReducerImpl(updateWorkInProgressHook(), currentHook, reducer);
	}
	function updateReducerImpl(hook, current, reducer) {
		var queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
		if (null !== pendingQueue) {
			if (null !== baseQueue) {
				var baseFirst = baseQueue.next;
				baseQueue.next = pendingQueue.next;
				pendingQueue.next = baseFirst;
			}
			current.baseQueue = baseQueue = pendingQueue;
			queue.pending = null;
		}
		pendingQueue = hook.baseState;
		if (null === baseQueue) hook.memoizedState = pendingQueue;
		else {
			current = baseQueue.next;
			var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$64 = !1;
			do {
				var updateLane = update.lane & -536870913;
				if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					var revertLane = update.revertLane;
					if (0 === revertLane) null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
					else if ((renderLanes & revertLane) === revertLane) {
						update = update.next;
						revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
						continue;
					} else updateLane = {
						lane: 0,
						revertLane: update.revertLane,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
					updateLane = update.action;
					shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
					pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
				} else revertLane = {
					lane: updateLane,
					revertLane: update.revertLane,
					gesture: update.gesture,
					action: update.action,
					hasEagerState: update.hasEagerState,
					eagerState: update.eagerState,
					next: null
				}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
				update = update.next;
			} while (null !== update && update !== current);
			null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
			if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = !0, didReadFromEntangledAsyncAction$64 && (reducer = currentEntangledActionThenable, null !== reducer))) throw reducer;
			hook.memoizedState = pendingQueue;
			hook.baseState = baseFirst;
			hook.baseQueue = newBaseQueueLast;
			queue.lastRenderedState = pendingQueue;
		}
		null === baseQueue && (queue.lanes = 0);
		return [hook.memoizedState, queue.dispatch];
	}
	function rerenderReducer(reducer) {
		var hook = updateWorkInProgressHook(), queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
		if (null !== lastRenderPhaseUpdate) {
			queue.pending = null;
			var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
			do
				newState = reducer(newState, update.action), update = update.next;
			while (update !== lastRenderPhaseUpdate);
			objectIs(newState, hook.memoizedState) || (didReceiveUpdate = !0);
			hook.memoizedState = newState;
			null === hook.baseQueue && (hook.baseState = newState);
			queue.lastRenderedState = newState;
		}
		return [newState, dispatch];
	}
	function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
		var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
		if (isHydrating$jscomp$0) {
			if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
			getServerSnapshot = getServerSnapshot();
		} else getServerSnapshot = getSnapshot();
		var snapshotChanged = !objectIs((currentHook || hook).memoizedState, getServerSnapshot);
		snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = !0);
		hook = hook.queue;
		updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [subscribe]);
		subscribe = hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && 0 !== (workInProgressHook.memoizedState.tag & 1);
		pushSimpleEffect(subscribe ? 9 : 8, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, hook, getServerSnapshot, getSnapshot), null);
		if (subscribe) {
			fiber.flags |= 2048;
			if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
			isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
		}
		return getServerSnapshot;
	}
	function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
		fiber.flags |= 16384;
		fiber = {
			getSnapshot,
			value: renderedSnapshot
		};
		getSnapshot = currentlyRenderingFiber.updateQueue;
		null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
	}
	function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
		inst.value = nextSnapshot;
		inst.getSnapshot = getSnapshot;
		checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
	}
	function subscribeToStore(fiber, inst, subscribe) {
		return subscribe(function() {
			checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
		});
	}
	function checkIfSnapshotChanged(inst) {
		var latestGetSnapshot = inst.getSnapshot;
		inst = inst.value;
		try {
			var nextValue = latestGetSnapshot();
			return !objectIs(inst, nextValue);
		} catch (error) {
			return !0;
		}
	}
	function forceStoreRerender(fiber) {
		var root = enqueueConcurrentRenderForLane(fiber, 2);
		null !== root && scheduleUpdateOnFiber(root, fiber, 2);
	}
	function mountStateImpl(initialState) {
		var hook = mountWorkInProgressHook();
		if ("function" === typeof initialState) {
			var initialStateInitializer = initialState;
			initialState = initialStateInitializer();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					initialStateInitializer();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
		}
		hook.memoizedState = hook.baseState = initialState;
		hook.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: basicStateReducer,
			lastRenderedState: initialState
		};
		return hook;
	}
	function updateOptimisticImpl(hook, current, passthrough, reducer) {
		hook.baseState = passthrough;
		return updateReducerImpl(hook, currentHook, "function" === typeof reducer ? reducer : basicStateReducer);
	}
	function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
		if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
		fiber = actionQueue.action;
		if (null !== fiber) {
			var actionNode = {
				payload,
				action: fiber,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(listener) {
					actionNode.listeners.push(listener);
				}
			};
			null !== ReactSharedInternals.T ? setPendingState(!0) : actionNode.isTransition = !1;
			setState(actionNode);
			setPendingState = actionQueue.pending;
			null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
		}
	}
	function runActionStateAction(actionQueue, node) {
		var action = node.action, payload = node.payload, prevState = actionQueue.state;
		if (node.isTransition) {
			var prevTransition = ReactSharedInternals.T, currentTransition = {};
			currentTransition.types = null !== prevTransition ? prevTransition.types : null;
			ReactSharedInternals.T = currentTransition;
			try {
				var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
				null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
				handleActionReturnValue(actionQueue, node, returnValue);
			} catch (error) {
				onActionError(actionQueue, node, error);
			} finally {
				null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
			}
		} else try {
			prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
		} catch (error$70) {
			onActionError(actionQueue, node, error$70);
		}
	}
	function handleActionReturnValue(actionQueue, node, returnValue) {
		null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(function(nextState) {
			onActionSuccess(actionQueue, node, nextState);
		}, function(error) {
			return onActionError(actionQueue, node, error);
		}) : onActionSuccess(actionQueue, node, returnValue);
	}
	function onActionSuccess(actionQueue, actionNode, nextState) {
		actionNode.status = "fulfilled";
		actionNode.value = nextState;
		notifyActionListeners(actionNode);
		actionQueue.state = nextState;
		actionNode = actionQueue.pending;
		null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
	}
	function onActionError(actionQueue, actionNode, error) {
		var last = actionQueue.pending;
		actionQueue.pending = null;
		if (null !== last) {
			last = last.next;
			do
				actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
			while (actionNode !== last);
		}
		actionQueue.action = null;
	}
	function notifyActionListeners(actionNode) {
		actionNode = actionNode.listeners;
		for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
	}
	function actionStateReducer(oldState, newState) {
		return newState;
	}
	function mountActionState(action, initialStateProp) {
		if (isHydrating) {
			var ssrFormState = workInProgressRoot.formState;
			if (null !== ssrFormState) {
				a: {
					var JSCompiler_inline_result = currentlyRenderingFiber;
					if (isHydrating) {
						if (nextHydratableInstance) {
							b: {
								var JSCompiler_inline_result$jscomp$0 = nextHydratableInstance;
								for (var inRootOrSingleton = rootOrSingletonContext; 8 !== JSCompiler_inline_result$jscomp$0.nodeType;) {
									if (!inRootOrSingleton) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
									JSCompiler_inline_result$jscomp$0 = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
									if (null === JSCompiler_inline_result$jscomp$0) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
								}
								inRootOrSingleton = JSCompiler_inline_result$jscomp$0.data;
								JSCompiler_inline_result$jscomp$0 = "F!" === inRootOrSingleton || "F" === inRootOrSingleton ? JSCompiler_inline_result$jscomp$0 : null;
							}
							if (JSCompiler_inline_result$jscomp$0) {
								nextHydratableInstance = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
								JSCompiler_inline_result = "F!" === JSCompiler_inline_result$jscomp$0.data;
								break a;
							}
						}
						throwOnHydrationMismatch(JSCompiler_inline_result);
					}
					JSCompiler_inline_result = !1;
				}
				JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
			}
		}
		ssrFormState = mountWorkInProgressHook();
		ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
		JSCompiler_inline_result = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: actionStateReducer,
			lastRenderedState: initialStateProp
		};
		ssrFormState.queue = JSCompiler_inline_result;
		ssrFormState = dispatchSetState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result);
		JSCompiler_inline_result.dispatch = ssrFormState;
		JSCompiler_inline_result = mountStateImpl(!1);
		inRootOrSingleton = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !1, JSCompiler_inline_result.queue);
		JSCompiler_inline_result = mountWorkInProgressHook();
		JSCompiler_inline_result$jscomp$0 = {
			state: initialStateProp,
			dispatch: null,
			action,
			pending: null
		};
		JSCompiler_inline_result.queue = JSCompiler_inline_result$jscomp$0;
		ssrFormState = dispatchActionState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result$jscomp$0, inRootOrSingleton, ssrFormState);
		JSCompiler_inline_result$jscomp$0.dispatch = ssrFormState;
		JSCompiler_inline_result.memoizedState = action;
		return [
			initialStateProp,
			ssrFormState,
			!1
		];
	}
	function updateActionState(action) {
		return updateActionStateImpl(updateWorkInProgressHook(), currentHook, action);
	}
	function updateActionStateImpl(stateHook, currentStateHook, action) {
		currentStateHook = updateReducerImpl(stateHook, currentStateHook, actionStateReducer)[0];
		stateHook = updateReducer(basicStateReducer)[0];
		if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then) try {
			var state = useThenable(currentStateHook);
		} catch (x) {
			if (x === SuspenseException) throw SuspenseActionException;
			throw x;
		}
		else state = currentStateHook;
		currentStateHook = updateWorkInProgressHook();
		var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
		action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(9, { destroy: void 0 }, actionStateActionEffect.bind(null, actionQueue, action), null));
		return [
			state,
			dispatch,
			stateHook
		];
	}
	function actionStateActionEffect(actionQueue, action) {
		actionQueue.action = action;
	}
	function rerenderActionState(action) {
		var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
		if (null !== currentStateHook) return updateActionStateImpl(stateHook, currentStateHook, action);
		updateWorkInProgressHook();
		stateHook = stateHook.memoizedState;
		currentStateHook = updateWorkInProgressHook();
		var dispatch = currentStateHook.queue.dispatch;
		currentStateHook.memoizedState = action;
		return [
			stateHook,
			dispatch,
			!1
		];
	}
	function pushSimpleEffect(tag, inst, create, deps) {
		tag = {
			tag,
			create,
			deps,
			inst,
			next: null
		};
		inst = currentlyRenderingFiber.updateQueue;
		null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
		create = inst.lastEffect;
		null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
		return tag;
	}
	function updateRef() {
		return updateWorkInProgressHook().memoizedState;
	}
	function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = mountWorkInProgressHook();
		currentlyRenderingFiber.flags |= fiberFlags;
		hook.memoizedState = pushSimpleEffect(1 | hookFlags, { destroy: void 0 }, create, void 0 === deps ? null : deps);
	}
	function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var inst = hook.memoizedState.inst;
		null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(1 | hookFlags, inst, create, deps));
	}
	function mountEffect(create, deps) {
		mountEffectImpl(8390656, 8, create, deps);
	}
	function updateEffect(create, deps) {
		updateEffectImpl(2048, 8, create, deps);
	}
	function useEffectEventImpl(payload) {
		currentlyRenderingFiber.flags |= 4;
		var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
		if (null === componentUpdateQueue) componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
		else {
			var events = componentUpdateQueue.events;
			null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
		}
	}
	function updateEvent(callback) {
		var ref = updateWorkInProgressHook().memoizedState;
		useEffectEventImpl({
			ref,
			nextImpl: callback
		});
		return function() {
			if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
			return ref.impl.apply(void 0, arguments);
		};
	}
	function updateInsertionEffect(create, deps) {
		return updateEffectImpl(4, 2, create, deps);
	}
	function updateLayoutEffect(create, deps) {
		return updateEffectImpl(4, 4, create, deps);
	}
	function imperativeHandleEffect(create, ref) {
		if ("function" === typeof ref) {
			create = create();
			var refCleanup = ref(create);
			return function() {
				"function" === typeof refCleanup ? refCleanup() : ref(null);
			};
		}
		if (null !== ref && void 0 !== ref) return create = create(), ref.current = create, function() {
			ref.current = null;
		};
	}
	function updateImperativeHandle(ref, create, deps) {
		deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
		updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
	}
	function mountDebugValue() {}
	function updateCallback(callback, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		hook.memoizedState = [callback, deps];
		return callback;
	}
	function updateMemo(nextCreate, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		prevState = nextCreate();
		if (shouldDoubleInvokeUserFnsInHooksDEV) {
			setIsStrictModeForDevtools(!0);
			try {
				nextCreate();
			} finally {
				setIsStrictModeForDevtools(!1);
			}
		}
		hook.memoizedState = [prevState, deps];
		return prevState;
	}
	function mountDeferredValueImpl(hook, value, initialValue) {
		if (void 0 === initialValue || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return hook.memoizedState = value;
		hook.memoizedState = initialValue;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return initialValue;
	}
	function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
		if (objectIs(value, prevValue)) return value;
		if (null !== currentTreeHiddenStackCursor.current) return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = !0), hook;
		if (0 === (renderLanes & 106) || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return didReceiveUpdate = !0, hook.memoizedState = value;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return prevValue;
	}
	function startTransition(fiber, queue, pendingState, finishedState, callback) {
		var previousPriority = ReactDOMSharedInternals.p;
		ReactDOMSharedInternals.p = 0 !== previousPriority && 8 > previousPriority ? previousPriority : 8;
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		dispatchOptimisticSetState(fiber, !1, queue, pendingState);
		try {
			var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) dispatchSetStateInternal(fiber, queue, chainThenableValue(returnValue, finishedState), requestUpdateLane(fiber));
			else dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
		} catch (error) {
			dispatchSetStateInternal(fiber, queue, {
				then: function() {},
				status: "rejected",
				reason: error
			}, requestUpdateLane());
		} finally {
			ReactDOMSharedInternals.p = previousPriority, null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function noop() {}
	function startHostTransition(formFiber, pendingState, action, formData) {
		if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
		startTransition(formFiber, ensureFormComponentIsStateful(formFiber).queue, pendingState, sharedNotPendingObject, null === action ? noop : function() {
			requestFormReset$1(formFiber);
			return action(formData);
		});
	}
	function ensureFormComponentIsStateful(formFiber) {
		var existingStateHook = formFiber.memoizedState;
		if (null !== existingStateHook) return existingStateHook;
		existingStateHook = {
			memoizedState: sharedNotPendingObject,
			baseState: sharedNotPendingObject,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: sharedNotPendingObject
			},
			next: null
		};
		var initialResetState = {};
		existingStateHook.next = {
			memoizedState: initialResetState,
			baseState: initialResetState,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: initialResetState
			},
			next: null
		};
		formFiber.memoizedState = existingStateHook;
		formFiber = formFiber.alternate;
		null !== formFiber && (formFiber.memoizedState = existingStateHook);
		return existingStateHook;
	}
	function requestFormReset$1(formFiber) {
		var stateHook = ensureFormComponentIsStateful(formFiber);
		null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
		dispatchSetStateInternal(formFiber, stateHook.next.queue, {}, requestUpdateLane());
	}
	function useHostTransitionStatus() {
		return readContext(HostTransitionContext);
	}
	function updateId() {
		return updateWorkInProgressHook().memoizedState;
	}
	function updateRefresh() {
		return updateWorkInProgressHook().memoizedState;
	}
	function refreshCache(fiber) {
		for (var provider = fiber.return; null !== provider;) {
			switch (provider.tag) {
				case 24:
				case 3:
					var lane = requestUpdateLane();
					fiber = createUpdate(lane);
					var root$73 = enqueueUpdate(provider, fiber, lane);
					null !== root$73 && (scheduleUpdateOnFiber(root$73, provider, lane), entangleTransitions(root$73, provider, lane));
					provider = { cache: createCache() };
					fiber.payload = provider;
					return;
			}
			provider = provider.return;
		}
	}
	function dispatchReducerAction(fiber, queue, action) {
		var lane = requestUpdateLane();
		action = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
	}
	function dispatchSetState(fiber, queue, action) {
		dispatchSetStateInternal(fiber, queue, action, requestUpdateLane());
	}
	function dispatchSetStateInternal(fiber, queue, action, lane) {
		var update = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
		else {
			var alternate = fiber.alternate;
			if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate)) try {
				var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
				update.hasEagerState = !0;
				update.eagerState = eagerState;
				if (objectIs(eagerState, currentState)) return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), !1;
			} catch (error) {}
			action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
			if (null !== action) return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), !0;
		}
		return !1;
	}
	function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
		action = {
			lane: 2,
			revertLane: requestTransitionLane(),
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) {
			if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
		} else throwIfDuringRender = enqueueConcurrentHookUpdate(fiber, queue, action, 2), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
	}
	function isRenderPhaseUpdate(fiber) {
		var alternate = fiber.alternate;
		return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
	}
	function enqueueRenderPhaseUpdate(queue, update) {
		didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = !0;
		var pending = queue.pending;
		null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
		queue.pending = update;
	}
	function entangleTransitionUpdate(root, queue, lane) {
		if (0 !== (lane & 4194048)) {
			var queueLanes = queue.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			queue.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	var ContextOnlyDispatcher = {
		readContext,
		use,
		useCallback: throwInvalidHookError,
		useContext: throwInvalidHookError,
		useEffect: throwInvalidHookError,
		useImperativeHandle: throwInvalidHookError,
		useLayoutEffect: throwInvalidHookError,
		useInsertionEffect: throwInvalidHookError,
		useMemo: throwInvalidHookError,
		useReducer: throwInvalidHookError,
		useRef: throwInvalidHookError,
		useState: throwInvalidHookError,
		useDebugValue: throwInvalidHookError,
		useDeferredValue: throwInvalidHookError,
		useTransition: throwInvalidHookError,
		useSyncExternalStore: throwInvalidHookError,
		useId: throwInvalidHookError,
		useHostTransitionStatus: throwInvalidHookError,
		useFormState: throwInvalidHookError,
		useActionState: throwInvalidHookError,
		useOptimistic: throwInvalidHookError,
		useMemoCache: throwInvalidHookError,
		useCacheRefresh: throwInvalidHookError,
		useEffectEvent: throwInvalidHookError
	};
	var HooksDispatcherOnMount = {
		readContext,
		use,
		useCallback: function(callback, deps) {
			mountWorkInProgressHook().memoizedState = [callback, void 0 === deps ? null : deps];
			return callback;
		},
		useContext: readContext,
		useEffect: mountEffect,
		useImperativeHandle: function(ref, create, deps) {
			deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
			mountEffectImpl(4194308, 4, imperativeHandleEffect.bind(null, create, ref), deps);
		},
		useLayoutEffect: function(create, deps) {
			return mountEffectImpl(4194308, 4, create, deps);
		},
		useInsertionEffect: function(create, deps) {
			mountEffectImpl(4, 2, create, deps);
		},
		useMemo: function(nextCreate, deps) {
			var hook = mountWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var nextValue = nextCreate();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					nextCreate();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
			hook.memoizedState = [nextValue, deps];
			return nextValue;
		},
		useReducer: function(reducer, initialArg, init) {
			var hook = mountWorkInProgressHook();
			if (void 0 !== init) {
				var initialState = init(initialArg);
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						init(initialArg);
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
			} else initialState = initialArg;
			hook.memoizedState = hook.baseState = initialState;
			reducer = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: reducer,
				lastRenderedState: initialState
			};
			hook.queue = reducer;
			reducer = reducer.dispatch = dispatchReducerAction.bind(null, currentlyRenderingFiber, reducer);
			return [hook.memoizedState, reducer];
		},
		useRef: function(initialValue) {
			var hook = mountWorkInProgressHook();
			initialValue = { current: initialValue };
			return hook.memoizedState = initialValue;
		},
		useState: function(initialState) {
			initialState = mountStateImpl(initialState);
			var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
			queue.dispatch = dispatch;
			return [initialState.memoizedState, dispatch];
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return mountDeferredValueImpl(mountWorkInProgressHook(), value, initialValue);
		},
		useTransition: function() {
			var stateHook = mountStateImpl(!1);
			stateHook = startTransition.bind(null, currentlyRenderingFiber, stateHook.queue, !0, !1);
			mountWorkInProgressHook().memoizedState = stateHook;
			return [!1, stateHook];
		},
		useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
			var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
			if (isHydrating) {
				if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
				getServerSnapshot = getServerSnapshot();
			} else {
				getServerSnapshot = getSnapshot();
				if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
				0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
			}
			hook.memoizedState = getServerSnapshot;
			var inst = {
				value: getServerSnapshot,
				getSnapshot
			};
			hook.queue = inst;
			mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [subscribe]);
			fiber.flags |= 2048;
			pushSimpleEffect(9, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, inst, getServerSnapshot, getSnapshot), null);
			return getServerSnapshot;
		},
		useId: function() {
			var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
			if (isHydrating) {
				var JSCompiler_inline_result = treeContextOverflow;
				var idWithLeadingBit = treeContextId;
				JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
				identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
				JSCompiler_inline_result = localIdCounter++;
				0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
				identifierPrefix += "_";
			} else JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
			return hook.memoizedState = identifierPrefix;
		},
		useHostTransitionStatus,
		useFormState: mountActionState,
		useActionState: mountActionState,
		useOptimistic: function(passthrough) {
			var hook = mountWorkInProgressHook();
			hook.memoizedState = hook.baseState = passthrough;
			var queue = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			hook.queue = queue;
			hook = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !0, queue);
			queue.dispatch = hook;
			return [passthrough, hook];
		},
		useMemoCache,
		useCacheRefresh: function() {
			return mountWorkInProgressHook().memoizedState = refreshCache.bind(null, currentlyRenderingFiber);
		},
		useEffectEvent: function(callback) {
			var hook = mountWorkInProgressHook(), ref = { impl: callback };
			hook.memoizedState = ref;
			return function() {
				if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
				return ref.impl.apply(void 0, arguments);
			};
		}
	};
	var HooksDispatcherOnUpdate = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: updateReducer,
		useRef: updateRef,
		useState: function() {
			return updateReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return updateDeferredValueImpl(updateWorkInProgressHook(), currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: updateActionState,
		useActionState: updateActionState,
		useOptimistic: function(passthrough, reducer) {
			return updateOptimisticImpl(updateWorkInProgressHook(), currentHook, passthrough, reducer);
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	var HooksDispatcherOnRerender = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: rerenderReducer,
		useRef: updateRef,
		useState: function() {
			return rerenderReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			var hook = updateWorkInProgressHook();
			return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(hook, currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: rerenderActionState,
		useActionState: rerenderActionState,
		useOptimistic: function(passthrough, reducer) {
			var hook = updateWorkInProgressHook();
			if (null !== currentHook) return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
			hook.baseState = passthrough;
			return [passthrough, hook.queue.dispatch];
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	function applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, nextProps) {
		ctor = workInProgress.memoizedState;
		getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
		getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
		workInProgress.memoizedState = getDerivedStateFromProps;
		0 === workInProgress.lanes && (workInProgress.updateQueue.baseState = getDerivedStateFromProps);
	}
	var classComponentUpdater = {
		enqueueSetState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueReplaceState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 1;
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueForceUpdate: function(inst, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 2;
			void 0 !== callback && null !== callback && (update.callback = callback);
			callback = enqueueUpdate(inst, update, lane);
			null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
		}
	};
	function checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) {
		workInProgress = workInProgress.stateNode;
		return "function" === typeof workInProgress.shouldComponentUpdate ? workInProgress.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : !0;
	}
	function callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext) {
		workInProgress = instance.state;
		"function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
		"function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
		instance.state !== workInProgress && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
	}
	function resolveClassComponentProps(Component, baseProps) {
		var newProps = baseProps;
		if ("ref" in baseProps) {
			newProps = {};
			for (var propName in baseProps) "ref" !== propName && (newProps[propName] = baseProps[propName]);
		}
		if (Component = Component.defaultProps) {
			newProps === baseProps && (newProps = assign({}, newProps));
			for (var propName$77 in Component) void 0 === newProps[propName$77] && (newProps[propName$77] = Component[propName$77]);
		}
		return newProps;
	}
	function defaultOnUncaughtError(error) {
		reportGlobalError(error);
	}
	function defaultOnCaughtError(error) {
		console.error(error);
	}
	function defaultOnRecoverableError(error) {
		reportGlobalError(error);
	}
	function logUncaughtError(root, errorInfo) {
		try {
			(0, root.onUncaughtError)(errorInfo.value, { componentStack: errorInfo.stack });
		} catch (e$78) {
			setTimeout(function() {
				throw e$78;
			});
		}
	}
	function logCaughtError(root, boundary, errorInfo) {
		try {
			(0, root.onCaughtError)(errorInfo.value, {
				componentStack: errorInfo.stack,
				errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
			});
		} catch (e$79) {
			setTimeout(function() {
				throw e$79;
			});
		}
	}
	function createRootErrorUpdate(root, errorInfo, lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		lane.payload = { element: null };
		lane.callback = function() {
			logUncaughtError(root, errorInfo);
		};
		return lane;
	}
	function createClassErrorUpdate(lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		return lane;
	}
	function initializeClassErrorUpdate(update, root, fiber, errorInfo) {
		var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
		if ("function" === typeof getDerivedStateFromError) {
			var error = errorInfo.value;
			update.payload = function() {
				return getDerivedStateFromError(error);
			};
			update.callback = function() {
				logCaughtError(root, fiber, errorInfo);
			};
		}
		var inst = fiber.stateNode;
		null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
			logCaughtError(root, fiber, errorInfo);
			"function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
			var stack = errorInfo.stack;
			this.componentDidCatch(errorInfo.value, { componentStack: null !== stack ? stack : "" });
		});
	}
	function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {
		sourceFiber.flags |= 32768;
		if (null !== value && "object" === typeof value && "function" === typeof value.then) {
			returnFiber = sourceFiber.alternate;
			null !== returnFiber && propagateParentContextChanges(returnFiber, sourceFiber, rootRenderLanes, !0);
			sourceFiber = suspenseHandlerStackCursor.current;
			if (null !== sourceFiber) {
				switch (sourceFiber.tag) {
					case 31:
					case 13:
					case 19: return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root, value, rootRenderLanes)), !1;
					case 22: return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([value])
					}, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root, value, rootRenderLanes)), !1;
				}
				throw Error(formatProdErrorMessage(435, sourceFiber.tag));
			}
			attachPingListener(root, value, rootRenderLanes);
			renderDidSuspendDelayIfPossible();
			return !1;
		}
		if (isHydrating) return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), { cause: value }), queueHydrationError(createCapturedValueAtFiber(returnFiber, sourceFiber))), root = root.current.alternate, root.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(root.stateNode, value, rootRenderLanes), enqueueCapturedUpdate(root, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), !1;
		var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
		wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
		null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
		4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
		if (null === returnFiber) return !0;
		value = createCapturedValueAtFiber(value, sourceFiber);
		sourceFiber = returnFiber;
		do {
			switch (sourceFiber.tag) {
				case 3: return sourceFiber.flags |= 65536, root = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root, root = createRootErrorUpdate(sourceFiber.stateNode, value, root), enqueueCapturedUpdate(sourceFiber, root), !1;
				case 1:
					returnFiber = sourceFiber.type;
					wrapperError = sourceFiber.stateNode;
					if (0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError)))) return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(rootRenderLanes, root, sourceFiber, value), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), !1;
					break;
				case 22: if (null !== sourceFiber.memoizedState) return sourceFiber.flags |= 65536, !1;
			}
			sourceFiber = sourceFiber.return;
		} while (null !== sourceFiber);
		return !1;
	}
	var SelectiveHydrationException = Error(formatProdErrorMessage(461));
	var didReceiveUpdate = !1;
	function reconcileChildren(current, workInProgress, nextChildren, renderLanes) {
		workInProgress.child = null === current ? mountChildFibers(workInProgress, null, nextChildren, renderLanes) : reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
	}
	function updateForwardRef(current, workInProgress, Component, nextProps, renderLanes) {
		Component = Component.render;
		var ref = workInProgress.ref;
		if ("ref" in nextProps) {
			var propsWithoutRef = {};
			for (var key in nextProps) "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
		} else propsWithoutRef = nextProps;
		prepareToReadContext(workInProgress);
		nextProps = renderWithHooks(current, workInProgress, Component, propsWithoutRef, ref, renderLanes);
		key = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && key && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null === current) {
			var type = Component.type;
			if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare) return workInProgress.tag = 15, workInProgress.type = type, updateSimpleMemoComponent(current, workInProgress, type, nextProps, renderLanes);
			current = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
			current.ref = workInProgress.ref;
			current.return = workInProgress;
			return workInProgress.child = current;
		}
		type = current.child;
		if (!checkScheduledUpdateOrContext(current, renderLanes)) {
			var prevProps = type.memoizedProps;
			Component = Component.compare;
			Component = null !== Component ? Component : shallowEqual;
			if (Component(prevProps, nextProps) && current.ref === workInProgress.ref) return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		workInProgress.flags |= 1;
		current = createWorkInProgress(type, nextProps);
		current.ref = workInProgress.ref;
		current.return = workInProgress;
		return workInProgress.child = current;
	}
	function updateSimpleMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null !== current) {
			var prevProps = current.memoizedProps;
			if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref) if (didReceiveUpdate = !1, workInProgress.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes)) 0 !== (current.flags & 131072) && (didReceiveUpdate = !0);
			else return workInProgress.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
	}
	function updateOffscreenComponent(current, workInProgress, renderLanes, nextProps) {
		var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
		null === current && null === workInProgress.stateNode && (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		if ("hidden" === nextProps.mode) {
			if (0 !== (workInProgress.flags & 128)) {
				prevState = null !== prevState ? prevState.baseLanes | renderLanes : renderLanes;
				if (null !== current) {
					nextProps = workInProgress.child = current.child;
					for (nextChildren = 0; null !== nextProps;) nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
					nextProps = nextChildren & ~prevState;
				} else nextProps = 0, workInProgress.child = null;
				return deferHiddenOffscreenComponent(current, workInProgress, prevState, renderLanes, nextProps);
			}
			if (0 !== (renderLanes & 536870912)) workInProgress.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, null !== current && pushTransition(workInProgress, null !== prevState ? prevState.cachePool : null), null !== prevState ? pushHiddenContext(workInProgress, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress);
			else return nextProps = workInProgress.lanes = 536870912, deferHiddenOffscreenComponent(current, workInProgress, null !== prevState ? prevState.baseLanes | renderLanes : renderLanes, renderLanes, nextProps);
		} else null !== prevState ? (pushTransition(workInProgress, prevState.cachePool), pushHiddenContext(workInProgress, prevState), reuseSuspenseHandlerOnStack(), workInProgress.memoizedState = null) : (null !== current && pushTransition(workInProgress, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	function bailoutOffscreenComponent(current, workInProgress) {
		null !== current && 22 === current.tag || null !== workInProgress.stateNode || (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		return workInProgress.sibling;
	}
	function deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes) {
		var JSCompiler_inline_result = peekCacheFromPool();
		JSCompiler_inline_result = null === JSCompiler_inline_result ? null : {
			parent: CacheContext._currentValue,
			pool: JSCompiler_inline_result
		};
		workInProgress.memoizedState = {
			baseLanes: nextBaseLanes,
			cachePool: JSCompiler_inline_result
		};
		null !== current && pushTransition(workInProgress, null);
		reuseHiddenContextOnStack();
		pushOffscreenSuspenseHandler(workInProgress);
		null !== current && propagateParentContextChanges(current, workInProgress, renderLanes, !0);
		workInProgress.childLanes = remainingChildLanes;
		return null;
	}
	function mountActivityChildren(workInProgress, nextProps) {
		nextProps = mountWorkInProgressOffscreenFiber({
			mode: nextProps.mode,
			children: nextProps.children
		}, workInProgress.mode);
		nextProps.ref = workInProgress.ref;
		workInProgress.child = nextProps;
		nextProps.return = workInProgress;
		return nextProps;
	}
	function retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountActivityChildren(workInProgress, workInProgress.pendingProps);
		current.flags |= 2;
		popSuspenseHandler(workInProgress);
		workInProgress.memoizedState = null;
		return current;
	}
	function updateActivityComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, didSuspend = 0 !== (workInProgress.flags & 128);
		workInProgress.flags &= -129;
		if (null === current) {
			if (isHydrating) {
				if ("hidden" === nextProps.mode) return current = mountActivityChildren(workInProgress, nextProps), workInProgress.lanes = 536870912, current.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, bailoutOffscreenComponent(null, current);
				pushDehydratedActivitySuspenseHandler(workInProgress);
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" === current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				workInProgress.lanes = 536870912;
				return null;
			}
			return mountActivityChildren(workInProgress, nextProps);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated = prevState.dehydrated;
			pushDehydratedActivitySuspenseHandler(workInProgress);
			if (didSuspend) if (workInProgress.flags & 256) workInProgress.flags &= -257, workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			else if (null !== workInProgress.memoizedState) workInProgress.child = current.child, workInProgress.flags |= 128, workInProgress = null;
			else throw Error(formatProdErrorMessage(558));
			else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1), didSuspend = 0 !== (renderLanes & current.childLanes), didReceiveUpdate || didSuspend) {
				if (null === currentTreeHiddenStackCursor.current) {
					nextProps = workInProgressRoot;
					if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes), 0 !== dehydrated && dehydrated !== prevState.retryLane)) throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
					renderDidSuspendDelayIfPossible();
				}
				workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			} else current = prevState.treeContext, nextHydratableInstance = getNextHydratable(dehydrated.nextSibling), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current), workInProgress = mountActivityChildren(workInProgress, nextProps), workInProgress.flags |= 0x8001000;
			return workInProgress;
		}
		current = createWorkInProgress(current.child, {
			mode: nextProps.mode,
			children: nextProps.children
		});
		current.ref = workInProgress.ref;
		workInProgress.child = current;
		current.return = workInProgress;
		return current;
	}
	function markRef(current, workInProgress) {
		var ref = workInProgress.ref;
		if (null === ref) null !== current && null !== current.ref && (workInProgress.flags |= 4194816);
		else {
			if ("function" !== typeof ref && "object" !== typeof ref) throw Error(formatProdErrorMessage(284));
			if (null === current || current.ref !== ref) workInProgress.flags |= 4194816;
		}
	}
	function updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		Component = renderWithHooks(current, workInProgress, Component, nextProps, void 0, renderLanes);
		nextProps = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && nextProps && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, Component, renderLanes);
		return workInProgress.child;
	}
	function replayFunctionComponent(current, workInProgress, nextProps, Component, secondArg, renderLanes) {
		prepareToReadContext(workInProgress);
		workInProgress.updateQueue = null;
		nextProps = renderWithHooksAgain(workInProgress, Component, nextProps, secondArg);
		finishRenderingHooks(current);
		Component = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && Component && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateClassComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		if (null === workInProgress.stateNode) {
			var context = emptyContextObject, contextType = Component.contextType;
			"object" === typeof contextType && null !== contextType && (context = readContext(contextType));
			context = new Component(nextProps, context);
			workInProgress.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
			context.updater = classComponentUpdater;
			workInProgress.stateNode = context;
			context._reactInternals = workInProgress;
			context = workInProgress.stateNode;
			context.props = nextProps;
			context.state = workInProgress.memoizedState;
			context.refs = {};
			initializeUpdateQueue(workInProgress);
			contextType = Component.contextType;
			context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
			context.state = workInProgress.memoizedState;
			contextType = Component.getDerivedStateFromProps;
			"function" === typeof contextType && (applyDerivedStateFromProps(workInProgress, Component, contextType, nextProps), context.state = workInProgress.memoizedState);
			"function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress, nextProps, context, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress.memoizedState);
			"function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308);
			nextProps = !0;
		} else if (null === current) {
			context = workInProgress.stateNode;
			var unresolvedOldProps = workInProgress.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
			context.props = oldProps;
			var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
			contextType = emptyContextObject;
			"object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
			var getDerivedStateFromProps = Component.getDerivedStateFromProps;
			contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
			unresolvedOldProps = workInProgress.pendingProps !== unresolvedOldProps;
			contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(workInProgress, context, nextProps, contextType);
			hasForceUpdate = !1;
			var oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			oldContext = workInProgress.memoizedState;
			unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(workInProgress, Component, getDerivedStateFromProps, nextProps), oldContext = workInProgress.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, oldProps, nextProps, oldState, oldContext, contextType)) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), nextProps = !1);
		} else {
			context = workInProgress.stateNode;
			cloneUpdateQueue(current, workInProgress);
			contextType = workInProgress.memoizedProps;
			contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
			context.props = contextType$jscomp$0;
			getDerivedStateFromProps = workInProgress.pendingProps;
			oldState = context.context;
			oldContext = Component.contextType;
			oldProps = emptyContextObject;
			"object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
			unresolvedOldProps = Component.getDerivedStateFromProps;
			(oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(workInProgress, context, nextProps, oldProps);
			hasForceUpdate = !1;
			oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			var newState = workInProgress.memoizedState;
			contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(workInProgress, Component, unresolvedOldProps, nextProps), newState = workInProgress.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, contextType$jscomp$0, nextProps, oldState, newState, oldProps) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(nextProps, newState, oldProps)), "function" === typeof context.componentDidUpdate && (workInProgress.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), nextProps = !1);
		}
		context = nextProps;
		markRef(current, workInProgress);
		nextProps = 0 !== (workInProgress.flags & 128);
		context || nextProps ? (context = workInProgress.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress.flags |= 1, null !== current && nextProps ? (workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes), workInProgress.child = reconcileChildFibers(workInProgress, null, Component, renderLanes)) : reconcileChildren(current, workInProgress, Component, renderLanes), workInProgress.memoizedState = context.state, current = workInProgress.child) : current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		return current;
	}
	function mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes) {
		resetHydrationState();
		workInProgress.flags |= 256;
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	var SUSPENDED_MARKER = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function mountSuspenseOffscreenState(renderLanes) {
		return {
			baseLanes: renderLanes,
			cachePool: getSuspendedCache()
		};
	}
	function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes) {
		current = null !== current ? current.childLanes & ~renderLanes : 0;
		primaryTreeDidDefer && (current |= workInProgressDeferredLane);
		return current;
	}
	function updateSuspenseComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, showFallback = !1, didSuspend = 0 !== (workInProgress.flags & 128), JSCompiler_temp;
		(JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? !1 : 0 !== (suspenseStackCursor.current & 2));
		JSCompiler_temp && (showFallback = !0, workInProgress.flags &= -129);
		JSCompiler_temp = 0 !== (workInProgress.flags & 32);
		workInProgress.flags &= -33;
		if (null === current) {
			if (isHydrating) {
				showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress) : reuseSuspenseHandlerOnStack();
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" !== current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				isSuspenseInstanceFallback(current) ? workInProgress.lanes = 32 : workInProgress.lanes = 536870912;
				return null;
			}
			didSuspend = nextProps.children;
			nextProps = nextProps.fallback;
			if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = workInProgress.mode, didSuspend = mountWorkInProgressOffscreenFiber({
				mode: "hidden",
				children: didSuspend
			}, showFallback), nextProps = createFiberFromFragment(nextProps, showFallback, renderLanes, null), didSuspend.return = workInProgress, nextProps.return = workInProgress, didSuspend.sibling = nextProps, workInProgress.child = didSuspend, nextProps = workInProgress.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes), nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
			pushPrimaryTreeSuspenseHandler(workInProgress);
			return mountSuspensePrimaryChildren(workInProgress, didSuspend);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated$96 = prevState.dehydrated;
			if (null !== dehydrated$96) return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, JSCompiler_temp, nextProps, dehydrated$96, prevState, renderLanes);
		}
		if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = nextProps.fallback, didSuspend = workInProgress.mode, prevState = current.child, dehydrated$96 = prevState.sibling, nextProps = createWorkInProgress(prevState, {
			mode: "hidden",
			children: nextProps.children
		}), nextProps.subtreeFlags = prevState.subtreeFlags & 0x47f00000, null !== dehydrated$96 ? showFallback = createWorkInProgress(dehydrated$96, showFallback) : (showFallback = createFiberFromFragment(showFallback, didSuspend, renderLanes, null), showFallback.flags |= 2), showFallback.return = workInProgress, nextProps.return = workInProgress, nextProps.sibling = showFallback, workInProgress.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress.child, showFallback = current.child.memoizedState, null === showFallback ? showFallback = mountSuspenseOffscreenState(renderLanes) : (didSuspend = showFallback.cachePool, null !== didSuspend ? (prevState = CacheContext._currentValue, didSuspend = didSuspend.parent !== prevState ? {
			parent: prevState,
			pool: prevState
		} : didSuspend) : didSuspend = getSuspendedCache(), showFallback = {
			baseLanes: showFallback.baseLanes | renderLanes,
			cachePool: didSuspend
		}), nextProps.memoizedState = showFallback, nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
		pushPrimaryTreeSuspenseHandler(workInProgress);
		renderLanes = current.child;
		current = renderLanes.sibling;
		renderLanes = createWorkInProgress(renderLanes, {
			mode: "visible",
			children: nextProps.children
		});
		renderLanes.return = workInProgress;
		renderLanes.sibling = null;
		null !== current && (JSCompiler_temp = workInProgress.deletions, null === JSCompiler_temp ? (workInProgress.deletions = [current], workInProgress.flags |= 16) : JSCompiler_temp.push(current));
		workInProgress.child = renderLanes;
		workInProgress.memoizedState = null;
		return renderLanes;
	}
	function mountSuspensePrimaryChildren(workInProgress, primaryChildren) {
		primaryChildren = mountWorkInProgressOffscreenFiber({
			mode: "visible",
			children: primaryChildren
		}, workInProgress.mode);
		primaryChildren.return = workInProgress;
		return workInProgress.child = primaryChildren;
	}
	function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
		offscreenProps = createFiberImplClass(22, offscreenProps, null, mode);
		offscreenProps.lanes = 0;
		return offscreenProps;
	}
	function retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountSuspensePrimaryChildren(workInProgress, workInProgress.pendingProps.children);
		current.flags |= 2;
		workInProgress.memoizedState = null;
		return current;
	}
	function updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, suspenseInstance, suspenseState, renderLanes) {
		if (didSuspend) {
			if (workInProgress.flags & 256) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags &= -257, retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			if (null !== workInProgress.memoizedState) return reuseSuspenseHandlerOnStack(), workInProgress.child = current.child, workInProgress.flags |= 128, null;
			reuseSuspenseHandlerOnStack();
			suspenseInstance = nextProps.fallback;
			suspenseState = workInProgress.mode;
			nextProps = mountWorkInProgressOffscreenFiber({
				mode: "visible",
				children: nextProps.children
			}, suspenseState);
			suspenseInstance = createFiberFromFragment(suspenseInstance, suspenseState, renderLanes, null);
			suspenseInstance.flags |= 2;
			nextProps.return = workInProgress;
			suspenseInstance.return = workInProgress;
			nextProps.sibling = suspenseInstance;
			workInProgress.child = nextProps;
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			nextProps = workInProgress.child;
			nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes);
			nextProps.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
			workInProgress.memoizedState = SUSPENDED_MARKER;
			return bailoutOffscreenComponent(null, nextProps);
		}
		pushPrimaryTreeSuspenseHandler(workInProgress);
		if (isSuspenseInstanceFallback(suspenseInstance)) {
			didPrimaryChildrenDefer = suspenseInstance.nextSibling && suspenseInstance.nextSibling.dataset;
			if (didPrimaryChildrenDefer) var digest = didPrimaryChildrenDefer.dgst;
			didPrimaryChildrenDefer = digest;
			"" !== didPrimaryChildrenDefer && (nextProps = Error(formatProdErrorMessage(419)), nextProps.stack = "", nextProps.digest = didPrimaryChildrenDefer, queueHydrationError({
				value: nextProps,
				source: null,
				stack: null
			}));
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1);
		didPrimaryChildrenDefer = 0 !== (renderLanes & current.childLanes);
		if (didReceiveUpdate || didPrimaryChildrenDefer) {
			if (null !== currentTreeHiddenStackCursor.current) return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			didPrimaryChildrenDefer = workInProgressRoot;
			if (null !== didPrimaryChildrenDefer && (nextProps = getBumpedLaneForHydration(didPrimaryChildrenDefer, renderLanes), 0 !== nextProps && nextProps !== suspenseState.retryLane)) throw suspenseState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(didPrimaryChildrenDefer, current, nextProps), SelectiveHydrationException;
			isSuspenseInstancePending(suspenseInstance) || renderDidSuspendDelayIfPossible();
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		if (isSuspenseInstancePending(suspenseInstance)) return workInProgress.flags |= 192, workInProgress.child = current.child, null;
		current = suspenseState.treeContext;
		nextHydratableInstance = getNextHydratable(suspenseInstance.nextSibling);
		hydrationParentFiber = workInProgress;
		isHydrating = !0;
		hydrationErrors = null;
		rootOrSingletonContext = !1;
		null !== current && restoreSuspendedTreeContext(workInProgress, current);
		workInProgress = mountSuspensePrimaryChildren(workInProgress, nextProps.children);
		workInProgress.flags |= 0x8001000;
		return workInProgress;
	}
	function scheduleSuspenseWorkOnFiber(fiber, renderLanes, propagationRoot) {
		fiber.lanes |= renderLanes;
		var alternate = fiber.alternate;
		null !== alternate && (alternate.lanes |= renderLanes);
		scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
	}
	function findLastContentRow(firstChild) {
		for (var lastContentRow = null; null !== firstChild;) {
			var currentRow = firstChild.alternate;
			null !== currentRow && null === findFirstSuspended(currentRow) && (lastContentRow = firstChild);
			firstChild = firstChild.sibling;
		}
		return lastContentRow;
	}
	function initSuspenseListRenderState(workInProgress, isBackwards, tail, lastContentRow, tailMode, treeForkCount) {
		var renderState = workInProgress.memoizedState;
		null === renderState ? workInProgress.memoizedState = {
			isBackwards,
			rendering: null,
			renderingStartTime: 0,
			last: lastContentRow,
			tail,
			tailMode,
			treeForkCount
		} : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount);
	}
	function reverseChildren(fiber) {
		var row = fiber.child;
		for (fiber.child = null; null !== row;) {
			var nextRow = row.sibling;
			row.sibling = fiber.child;
			fiber.child = row;
			row = nextRow;
		}
	}
	function updateSuspenseListComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
		nextProps = nextProps.children;
		var suspenseContext = suspenseStackCursor.current;
		if (workInProgress.flags & 128) return pushSuspenseListContext(workInProgress, suspenseContext), null;
		var shouldForceFallback = 0 !== (suspenseContext & 2);
		shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress.flags |= 128) : suspenseContext &= 1;
		pushSuspenseListContext(workInProgress, suspenseContext);
		"backwards" === revealOrder && null !== current ? (reverseChildren(current), reconcileChildren(current, workInProgress, nextProps, renderLanes), reverseChildren(current)) : reconcileChildren(current, workInProgress, nextProps, renderLanes);
		nextProps = isHydrating ? treeForkCount : 0;
		if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128)) a: for (current = workInProgress.child; null !== current;) {
			if (13 === current.tag) null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (19 === current.tag) scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (null !== current.child) {
				current.child.return = current;
				current = current.child;
				continue;
			}
			if (current === workInProgress) break a;
			for (; null === current.sibling;) {
				if (null === current.return || current.return === workInProgress) break a;
				current = current.return;
			}
			current.sibling.return = current.return;
			current = current.sibling;
		}
		switch (revealOrder) {
			case "backwards":
				renderLanes = findLastContentRow(workInProgress.child);
				null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null, reverseChildren(workInProgress));
				initSuspenseListRenderState(workInProgress, !0, revealOrder, null, tailMode, nextProps);
				break;
			case "unstable_legacy-backwards":
				renderLanes = null;
				revealOrder = workInProgress.child;
				for (workInProgress.child = null; null !== revealOrder;) {
					current = revealOrder.alternate;
					if (null !== current && null === findFirstSuspended(current)) {
						workInProgress.child = revealOrder;
						break;
					}
					current = revealOrder.sibling;
					revealOrder.sibling = renderLanes;
					renderLanes = revealOrder;
					revealOrder = current;
				}
				initSuspenseListRenderState(workInProgress, !0, renderLanes, null, tailMode, nextProps);
				break;
			case "together":
				initSuspenseListRenderState(workInProgress, !1, null, null, void 0, nextProps);
				break;
			case "independent":
				workInProgress.memoizedState = null;
				break;
			default: renderLanes = findLastContentRow(workInProgress.child), null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null), initSuspenseListRenderState(workInProgress, !1, revealOrder, renderLanes, tailMode, nextProps);
		}
		return workInProgress.child;
	}
	function updateContextProvider(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		pushProvider(workInProgress, workInProgress.type, newProps.value);
		reconcileChildren(current, workInProgress, newProps.children, renderLanes);
		return workInProgress.child;
	}
	function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
		null !== current && (workInProgress.dependencies = current.dependencies);
		workInProgressRootSkippedLanes |= workInProgress.lanes;
		if (0 === (renderLanes & workInProgress.childLanes)) if (null !== current) {
			if (propagateParentContextChanges(current, workInProgress, renderLanes, !1), 0 === (renderLanes & workInProgress.childLanes)) return null;
		} else return null;
		if (null !== current && workInProgress.child !== current.child) throw Error(formatProdErrorMessage(153));
		if (null !== workInProgress.child) {
			current = workInProgress.child;
			renderLanes = createWorkInProgress(current, current.pendingProps);
			workInProgress.child = renderLanes;
			for (renderLanes.return = workInProgress; null !== current.sibling;) current = current.sibling, renderLanes = renderLanes.sibling = createWorkInProgress(current, current.pendingProps), renderLanes.return = workInProgress;
			renderLanes.sibling = null;
		}
		return workInProgress.child;
	}
	function checkScheduledUpdateOrContext(current, renderLanes) {
		if (0 !== (current.lanes & renderLanes)) return !0;
		current = current.dependencies;
		return null !== current && checkIfContextChanged(current) ? !0 : !1;
	}
	function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes) {
		switch (workInProgress.tag) {
			case 3:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
				resetHydrationState();
				break;
			case 27:
			case 5:
				pushHostContext(workInProgress);
				break;
			case 4:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				break;
			case 10:
				pushProvider(workInProgress, workInProgress.type, workInProgress.memoizedProps.value);
				break;
			case 31:
				if (null !== workInProgress.memoizedState) return workInProgress.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress), null;
				break;
			case 13:
				var state$108 = workInProgress.memoizedState;
				if (null !== state$108) {
					if (null !== state$108.dehydrated) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags |= 128, null;
					state$108 = propagateParentContextChanges(current, workInProgress, renderLanes, !1);
					var primaryChildLanes = workInProgress.child.childLanes;
					if (state$108 || 0 !== (renderLanes & primaryChildLanes)) return updateSuspenseComponent(current, workInProgress, renderLanes);
					pushPrimaryTreeSuspenseHandler(workInProgress);
					current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
					return null !== current ? current.sibling : null;
				}
				pushPrimaryTreeSuspenseHandler(workInProgress);
				break;
			case 19:
				if (workInProgress.flags & 128) return updateSuspenseListComponent(current, workInProgress, renderLanes);
				primaryChildLanes = 0 !== (current.flags & 128);
				state$108 = 0 !== (renderLanes & workInProgress.childLanes);
				state$108 || (propagateParentContextChanges(current, workInProgress, renderLanes, !1), state$108 = 0 !== (renderLanes & workInProgress.childLanes));
				if (primaryChildLanes) {
					if (state$108) return updateSuspenseListComponent(current, workInProgress, renderLanes);
					workInProgress.flags |= 128;
				}
				primaryChildLanes = workInProgress.memoizedState;
				null !== primaryChildLanes && (primaryChildLanes.rendering = null, primaryChildLanes.tail = null, primaryChildLanes.lastEffect = null);
				pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
				if (state$108) break;
				else return null;
			case 22: return workInProgress.lanes = 0, updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
		}
		return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
	}
	function beginWork(current, workInProgress, renderLanes) {
		if (null !== current) if (current.memoizedProps !== workInProgress.pendingProps) didReceiveUpdate = !0;
		else {
			if (!checkScheduledUpdateOrContext(current, renderLanes) && 0 === (workInProgress.flags & 128)) return didReceiveUpdate = !1, attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
			didReceiveUpdate = 0 !== (current.flags & 131072) ? !0 : !1;
		}
		else didReceiveUpdate = !1, isHydrating && 0 !== (workInProgress.flags & 1048576) && pushTreeId(workInProgress, treeForkCount, workInProgress.index);
		workInProgress.lanes = 0;
		switch (workInProgress.tag) {
			case 16:
				a: {
					var props = workInProgress.pendingProps;
					current = resolveLazy(workInProgress.elementType);
					workInProgress.type = current;
					if ("function" === typeof current) shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress.tag = 1, workInProgress = updateClassComponent(null, workInProgress, current, props, renderLanes)) : (workInProgress.tag = 0, workInProgress = updateFunctionComponent(null, workInProgress, current, props, renderLanes));
					else {
						if (void 0 !== current && null !== current) {
							var $$typeof = current.$$typeof;
							if ($$typeof === REACT_FORWARD_REF_TYPE) {
								workInProgress.tag = 11;
								workInProgress = updateForwardRef(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_MEMO_TYPE) {
								workInProgress.tag = 14;
								workInProgress = updateMemoComponent(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_CONTEXT_TYPE) {
								workInProgress.tag = 10;
								workInProgress.type = current;
								workInProgress = updateContextProvider(null, workInProgress, renderLanes);
								break a;
							}
						}
						workInProgress = getComponentNameFromType(current) || current;
						throw Error(formatProdErrorMessage(306, workInProgress, ""));
					}
				}
				return workInProgress;
			case 0: return updateFunctionComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 1: return props = workInProgress.type, $$typeof = resolveClassComponentProps(props, workInProgress.pendingProps), updateClassComponent(current, workInProgress, props, $$typeof, renderLanes);
			case 3:
				a: {
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					if (null === current) throw Error(formatProdErrorMessage(387));
					props = workInProgress.pendingProps;
					var prevState = workInProgress.memoizedState;
					$$typeof = prevState.element;
					cloneUpdateQueue(current, workInProgress);
					processUpdateQueue(workInProgress, props, null, renderLanes);
					var nextState = workInProgress.memoizedState;
					props = nextState.cache;
					pushProvider(workInProgress, CacheContext, props);
					props !== prevState.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0);
					suspendIfUpdateReadFromEntangledAsyncAction();
					props = nextState.element;
					if (prevState.isDehydrated) if (prevState = {
						element: props,
						isDehydrated: !1,
						cache: nextState.cache
					}, workInProgress.updateQueue.baseState = prevState, workInProgress.memoizedState = prevState, workInProgress.flags & 256) {
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else if (props !== $$typeof) {
						$$typeof = createCapturedValueAtFiber(Error(formatProdErrorMessage(424)), workInProgress);
						queueHydrationError($$typeof);
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else {
						current = workInProgress.stateNode.containerInfo;
						switch (current.nodeType) {
							case 9:
								current = current.body;
								break;
							default: current = "HTML" === current.nodeName ? current.ownerDocument.body : current;
						}
						nextHydratableInstance = getNextHydratable(current.firstChild);
						hydrationParentFiber = workInProgress;
						isHydrating = !0;
						hydrationErrors = null;
						rootOrSingletonContext = !0;
						renderLanes = mountChildFibers(workInProgress, null, props, renderLanes);
						for (workInProgress.child = renderLanes; renderLanes;) renderLanes.flags = renderLanes.flags & -3 | 0x8001000, renderLanes = renderLanes.sibling;
					}
					else {
						resetHydrationState();
						if (props === $$typeof) {
							workInProgress = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
							break a;
						}
						reconcileChildren(current, workInProgress, props, renderLanes);
					}
					workInProgress = workInProgress.child;
				}
				return workInProgress;
			case 26: return markRef(current, workInProgress), null === current ? (renderLanes = getResource(workInProgress.type, null, workInProgress.pendingProps, null)) ? workInProgress.memoizedState = renderLanes : isHydrating || (workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, workInProgress)) : workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState), null;
			case 27: return pushHostContext(workInProgress), null === current && isHydrating && (props = workInProgress.stateNode = resolveSingletonInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current), hydrationParentFiber = workInProgress, rootOrSingletonContext = !0, $$typeof = nextHydratableInstance, isSingletonScope(workInProgress.type) ? (previousHydratableOnEnteringScopedSingleton = $$typeof, nextHydratableInstance = getNextHydratable(props.firstChild)) : nextHydratableInstance = $$typeof), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), markRef(current, workInProgress), null === current && (workInProgress.flags |= 4194304), workInProgress.child;
			case 5:
				if (null === current && isHydrating) {
					if ($$typeof = props = nextHydratableInstance) props = canHydrateInstance(props, workInProgress.type, workInProgress.pendingProps, rootOrSingletonContext), null !== props ? (workInProgress.stateNode = props, hydrationParentFiber = workInProgress, nextHydratableInstance = getNextHydratable(props.firstChild), rootOrSingletonContext = !1, $$typeof = !0) : $$typeof = !1;
					$$typeof || throwOnHydrationMismatch(workInProgress);
				}
				pushHostContext(workInProgress);
				$$typeof = workInProgress.type;
				prevState = workInProgress.pendingProps;
				nextState = null !== current ? current.memoizedProps : null;
				props = prevState.children;
				shouldSetTextContent($$typeof, prevState) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress.flags |= 32);
				null !== workInProgress.memoizedState && ($$typeof = renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, renderLanes), HostTransitionContext._currentValue = $$typeof);
				markRef(current, workInProgress);
				reconcileChildren(current, workInProgress, props, renderLanes);
				return workInProgress.child;
			case 6:
				if (null === current && isHydrating) {
					if (current = renderLanes = nextHydratableInstance) renderLanes = canHydrateTextInstance(renderLanes, workInProgress.pendingProps, rootOrSingletonContext), null !== renderLanes ? (workInProgress.stateNode = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null, current = !0) : current = !1;
					current || throwOnHydrationMismatch(workInProgress);
				}
				return null;
			case 13: return updateSuspenseComponent(current, workInProgress, renderLanes);
			case 4: return pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo), props = workInProgress.pendingProps, null === current ? workInProgress.child = reconcileChildFibers(workInProgress, null, props, renderLanes) : reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 11: return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 7: return props = workInProgress.pendingProps, markRef(current, workInProgress), reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 8: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 12: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 10: return updateContextProvider(current, workInProgress, renderLanes);
			case 9: return $$typeof = workInProgress.type._context, props = workInProgress.pendingProps.children, prepareToReadContext(workInProgress), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress.flags |= 1, reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 14: return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 15: return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 19: return updateSuspenseListComponent(current, workInProgress, renderLanes);
			case 31: return updateActivityComponent(current, workInProgress, renderLanes);
			case 22: return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: return prepareToReadContext(workInProgress), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, prevState = createCache(), $$typeof.pooledCache = prevState, prevState.refCount++, null !== prevState && ($$typeof.pooledCacheLanes |= renderLanes), $$typeof = prevState), workInProgress.memoizedState = {
				parent: props,
				cache: $$typeof
			}, initializeUpdateQueue(workInProgress), pushProvider(workInProgress, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes) && (cloneUpdateQueue(current, workInProgress), processUpdateQueue(workInProgress, null, null, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, prevState = workInProgress.memoizedState, $$typeof.parent !== props ? ($$typeof = {
				parent: props,
				cache: props
			}, workInProgress.memoizedState = $$typeof, 0 === workInProgress.lanes && (workInProgress.memoizedState = workInProgress.updateQueue.baseState = $$typeof), pushProvider(workInProgress, CacheContext, props)) : (props = prevState.cache, pushProvider(workInProgress, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0))), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 30: return null === workInProgress.stateNode && (workInProgress.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), props = workInProgress.pendingProps, null != props.name && "auto" !== props.name ? workInProgress.flags |= null === current ? 18882560 : 18874368 : isHydrating && pushMaterializedTreeId(workInProgress), null !== current && current.memoizedProps.name !== props.name ? workInProgress.flags |= 4194816 : markRef(current, workInProgress), reconcileChildren(current, workInProgress, props.children, renderLanes), workInProgress.child;
			case 29: throw workInProgress.pendingProps;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function markUpdate(workInProgress) {
		workInProgress.flags |= 4;
	}
	function preloadInstanceAndSuspendIfNeeded(workInProgress, type, oldProps, newProps, renderLanes) {
		var JSCompiler_temp;
		if (JSCompiler_temp = 0 !== (workInProgress.mode & 32)) JSCompiler_temp = null === oldProps ? maySuspendCommit(type, newProps) : maySuspendCommit(type, newProps) && (newProps.src !== oldProps.src || newProps.srcSet !== oldProps.srcSet);
		if (JSCompiler_temp) {
			if (workInProgress.flags |= 16777216, (renderLanes & 335544128) === renderLanes) if (workInProgress.stateNode.complete) workInProgress.flags |= 8192;
			else if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
			else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
		} else workInProgress.flags &= -16777217;
	}
	function preloadResourceAndSuspendIfNeeded(workInProgress, resource) {
		if ("stylesheet" !== resource.type || 0 !== (resource.state.loading & 4)) workInProgress.flags &= -16777217;
		else if (workInProgress.flags |= 16777216, !preloadResource(resource)) if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
		else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
	}
	function scheduleRetryEffect(workInProgress, retryQueue) {
		null !== retryQueue && (workInProgress.flags |= 4);
		workInProgress.flags & 16384 && (retryQueue = 22 !== workInProgress.tag ? claimNextRetryLane() : 536870912, workInProgress.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
	}
	function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
		if (!isHydrating) switch (renderState.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var tailNode = renderState.tail, lastTailNode = null; null !== tailNode;) null !== tailNode.alternate && (lastTailNode = tailNode), tailNode = tailNode.sibling;
				null === lastTailNode ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode.sibling = null;
				break;
			default:
				hasRenderedATailFallback = renderState.tail;
				for (tailNode = null; null !== hasRenderedATailFallback;) null !== hasRenderedATailFallback.alternate && (tailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
				null === tailNode ? renderState.tail = null : tailNode.sibling = null;
		}
	}
	function bubbleProperties(completedWork) {
		var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
		if (didBailout) for (var child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags & 0x47f00000, subtreeFlags |= child$113.flags & 0x47f00000, child$113.return = completedWork, child$113 = child$113.sibling;
		else for (child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags, subtreeFlags |= child$113.flags, child$113.return = completedWork, child$113 = child$113.sibling;
		completedWork.subtreeFlags |= subtreeFlags;
		completedWork.childLanes = newChildLanes;
		return didBailout;
	}
	function completeWork(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return bubbleProperties(workInProgress), null;
			case 1: return bubbleProperties(workInProgress), null;
			case 3:
				renderLanes = workInProgress.stateNode;
				newProps = null;
				null !== current && (newProps = current.memoizedState.cache);
				workInProgress.memoizedState.cache !== newProps && (workInProgress.flags |= 2048);
				popProvider(CacheContext);
				popHostContainer();
				renderLanes.pendingContext && (renderLanes.context = renderLanes.pendingContext, renderLanes.pendingContext = null);
				if (null === current || null === current.child) popHydrationState(workInProgress) ? markUpdate(workInProgress) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress.flags & 256) || (workInProgress.flags |= 1024, upgradeHydrationErrorsToRecoverable());
				bubbleProperties(workInProgress);
				return null;
			case 26:
				var type = workInProgress.type, nextResource = workInProgress.memoizedState;
				null === current ? (markUpdate(workInProgress), null !== nextResource ? (bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, null, newProps, renderLanes))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress), bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), workInProgress.flags &= -16777217) : (current = current.memoizedProps, current !== newProps && markUpdate(workInProgress), bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, current, newProps, renderLanes));
				return null;
			case 27:
				popHostContext(workInProgress);
				renderLanes = rootInstanceStackCursor.current;
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					current = contextStackCursor.current;
					popHydrationState(workInProgress) ? prepareToHydrateHostInstance(workInProgress, current) : (current = resolveSingletonInstance(type, newProps, renderLanes), workInProgress.stateNode = current, markUpdate(workInProgress));
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				return null;
			case 5:
				popHostContext(workInProgress);
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					nextResource = contextStackCursor.current;
					if (popHydrationState(workInProgress)) prepareToHydrateHostInstance(workInProgress, nextResource);
					else {
						var ownerDocument = getOwnerDocumentFromRootContainer(rootInstanceStackCursor.current);
						switch (nextResource) {
							case 1:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
								break;
							case 2:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
								break;
							default: switch (type) {
								case "svg":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
									break;
								case "math":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
									break;
								case "script":
									nextResource = ownerDocument.createElement("div");
									nextResource.innerHTML = "<script><\/script>";
									nextResource = nextResource.removeChild(nextResource.firstChild);
									break;
								case "select":
									nextResource = "string" === typeof newProps.is ? ownerDocument.createElement("select", { is: newProps.is }) : ownerDocument.createElement("select");
									newProps.multiple ? nextResource.multiple = !0 : newProps.size && (nextResource.size = newProps.size);
									break;
								default: nextResource = "string" === typeof newProps.is ? ownerDocument.createElement(type, { is: newProps.is }) : ownerDocument.createElement(type);
							}
						}
						nextResource[internalInstanceKey] = workInProgress;
						nextResource[internalPropsKey] = newProps;
						a: for (ownerDocument = workInProgress.child; null !== ownerDocument;) {
							if (5 === ownerDocument.tag || 6 === ownerDocument.tag) nextResource.appendChild(ownerDocument.stateNode);
							else if (4 !== ownerDocument.tag && 27 !== ownerDocument.tag && null !== ownerDocument.child) {
								ownerDocument.child.return = ownerDocument;
								ownerDocument = ownerDocument.child;
								continue;
							}
							if (ownerDocument === workInProgress) break a;
							for (; null === ownerDocument.sibling;) {
								if (null === ownerDocument.return || ownerDocument.return === workInProgress) break a;
								ownerDocument = ownerDocument.return;
							}
							ownerDocument.sibling.return = ownerDocument.return;
							ownerDocument = ownerDocument.sibling;
						}
						workInProgress.stateNode = nextResource;
						a: switch (setInitialProperties(nextResource, type, newProps), type) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								newProps = !!newProps.autoFocus;
								break a;
							case "img":
								newProps = !0;
								break a;
							default: newProps = !1;
						}
						newProps && markUpdate(workInProgress);
					}
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				preloadInstanceAndSuspendIfNeeded(workInProgress, workInProgress.type, null === current ? null : current.memoizedProps, workInProgress.pendingProps, renderLanes);
				return null;
			case 6:
				if (current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if ("string" !== typeof newProps && null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
					current = rootInstanceStackCursor.current;
					if (popHydrationState(workInProgress)) {
						current = workInProgress.stateNode;
						renderLanes = workInProgress.memoizedProps;
						newProps = null;
						type = hydrationParentFiber;
						if (null !== type) switch (type.tag) {
							case 27:
							case 5: newProps = type.memoizedProps;
						}
						current[internalInstanceKey] = workInProgress;
						current = current.nodeValue === renderLanes || null !== newProps && !0 === newProps.suppressHydrationWarning || checkForUnmatchedText(current.nodeValue, renderLanes) ? !0 : !1;
						current || throwOnHydrationMismatch(workInProgress, !0);
					} else current = getOwnerDocumentFromRootContainer(current).createTextNode(newProps), current[internalInstanceKey] = workInProgress, workInProgress.stateNode = current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 31:
				renderLanes = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState) {
					newProps = popHydrationState(workInProgress);
					if (null !== renderLanes) {
						if (null === current) {
							if (!newProps) throw Error(formatProdErrorMessage(318));
							current = workInProgress.memoizedState;
							current = null !== current ? current.dehydrated : null;
							if (!current) throw Error(formatProdErrorMessage(557));
							current[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						current = !1;
					} else renderLanes = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes), current = !0;
					if (!current) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
					if (0 !== (workInProgress.flags & 128)) throw Error(formatProdErrorMessage(558));
				}
				bubbleProperties(workInProgress);
				return null;
			case 13:
				newProps = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
					type = popHydrationState(workInProgress);
					if (null !== newProps && null !== newProps.dehydrated) {
						if (null === current) {
							if (!type) throw Error(formatProdErrorMessage(318));
							type = workInProgress.memoizedState;
							type = null !== type ? type.dehydrated : null;
							if (!type) throw Error(formatProdErrorMessage(317));
							type[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						type = !1;
					} else type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = !0;
					if (!type) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
				}
				popSuspenseHandler(workInProgress);
				if (0 !== (workInProgress.flags & 128)) return workInProgress.lanes = renderLanes, workInProgress;
				renderLanes = null !== newProps;
				current = null !== current && null !== current.memoizedState;
				renderLanes && (newProps = workInProgress.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
				renderLanes !== current && renderLanes && (workInProgress.child.flags |= 8192);
				scheduleRetryEffect(workInProgress, workInProgress.updateQueue);
				bubbleProperties(workInProgress);
				return null;
			case 4: return popHostContainer(), null === current && listenToAllSupportedEvents(workInProgress.stateNode.containerInfo), workInProgress.flags |= 67108864, bubbleProperties(workInProgress), null;
			case 10: return popProvider(workInProgress.type), bubbleProperties(workInProgress), null;
			case 19:
				popSuspenseListContext(workInProgress);
				newProps = workInProgress.memoizedState;
				if (null === newProps) return bubbleProperties(workInProgress), null;
				type = 0 !== (workInProgress.flags & 128);
				nextResource = newProps.rendering;
				if (null === nextResource) if (type) cutOffTailIfNeeded(newProps, !1);
				else {
					if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128)) for (current = workInProgress.child; null !== current;) {
						nextResource = findFirstSuspended(current);
						if (null !== nextResource) {
							workInProgress.flags |= 128;
							cutOffTailIfNeeded(newProps, !1);
							current = nextResource.updateQueue;
							workInProgress.updateQueue = current;
							scheduleRetryEffect(workInProgress, current);
							workInProgress.subtreeFlags = 0;
							current = renderLanes;
							for (renderLanes = workInProgress.child; null !== renderLanes;) resetWorkInProgress(renderLanes, current), renderLanes = renderLanes.sibling;
							pushSuspenseListContext(workInProgress, suspenseStackCursor.current & 1 | 2);
							isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
							return workInProgress.child;
						}
						current = current.sibling;
					}
					null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
				}
				else {
					if (!type) if (current = findFirstSuspended(nextResource), null !== current) {
						if (workInProgress.flags |= 128, type = !0, current = current.updateQueue, workInProgress.updateQueue = current, scheduleRetryEffect(workInProgress, current), cutOffTailIfNeeded(newProps, !0), null === newProps.tail && "collapsed" !== newProps.tailMode && "visible" !== newProps.tailMode && !nextResource.alternate && !isHydrating) return bubbleProperties(workInProgress), null;
					} else 2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
					newProps.isBackwards ? (nextResource.sibling = workInProgress.child, workInProgress.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress.child = nextResource, newProps.last = nextResource);
				}
				if (null !== newProps.tail) {
					current = newProps.tail;
					a: {
						for (renderLanes = current; null !== renderLanes;) {
							if (null !== renderLanes.alternate) {
								renderLanes = !1;
								break a;
							}
							renderLanes = renderLanes.sibling;
						}
						renderLanes = !0;
					}
					newProps.rendering = current;
					newProps.tail = current.sibling;
					newProps.renderingStartTime = now();
					current.sibling = null;
					nextResource = suspenseStackCursor.current;
					nextResource = type ? nextResource & 1 | 2 : nextResource & 1;
					"visible" === newProps.tailMode || "collapsed" === newProps.tailMode || !renderLanes || isHydrating ? pushSuspenseListContext(workInProgress, nextResource) : (renderLanes = nextResource, push(suspenseHandlerStackCursor, workInProgress), push(suspenseStackCursor, renderLanes), null === shellBoundary && (shellBoundary = workInProgress));
					isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
					return current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), newProps = null !== workInProgress.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress.flags |= 8192) : newProps && (workInProgress.flags |= 8192), newProps ? 0 !== (renderLanes & 536870912) && 0 === (workInProgress.flags & 128) && (bubbleProperties(workInProgress), workInProgress.subtreeFlags & 6 && (workInProgress.flags |= 8192)) : bubbleProperties(workInProgress), renderLanes = workInProgress.updateQueue, null !== renderLanes && scheduleRetryEffect(workInProgress, renderLanes.retryQueue), renderLanes = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress.memoizedState && null !== workInProgress.memoizedState.cachePool && (newProps = workInProgress.memoizedState.cachePool.pool), newProps !== renderLanes && (workInProgress.flags |= 2048), null !== current && pop(resumedCache), null;
			case 24: return renderLanes = null, null !== current && (renderLanes = current.memoizedState.cache), workInProgress.memoizedState.cache !== renderLanes && (workInProgress.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress), null;
			case 25: return null;
			case 30: return workInProgress.flags |= 33554432, bubbleProperties(workInProgress), null;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function unwindWork(current, workInProgress) {
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 1: return current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 3: return popProvider(CacheContext), popHostContainer(), current = workInProgress.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 26:
			case 27:
			case 5: return popHostContext(workInProgress), null;
			case 31:
				if (null !== workInProgress.memoizedState) {
					popSuspenseHandler(workInProgress);
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 13:
				popSuspenseHandler(workInProgress);
				current = workInProgress.memoizedState;
				if (null !== current && null !== current.dehydrated) {
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 19: return popSuspenseListContext(workInProgress), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, current = workInProgress.memoizedState, null !== current && (current.rendering = null, current.tail = null), workInProgress.flags |= 4, workInProgress) : null;
			case 4: return popHostContainer(), null;
			case 10: return popProvider(workInProgress.type), null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 24: return popProvider(CacheContext), null;
			case 25: return null;
			default: return null;
		}
	}
	function unwindInterruptedWork(current, interruptedWork) {
		popTreeContext(interruptedWork);
		switch (interruptedWork.tag) {
			case 3:
				popProvider(CacheContext);
				popHostContainer();
				break;
			case 26:
			case 27:
			case 5:
				popHostContext(interruptedWork);
				break;
			case 4:
				popHostContainer();
				break;
			case 31:
				null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
				break;
			case 13:
				popSuspenseHandler(interruptedWork);
				break;
			case 19:
				popSuspenseListContext(interruptedWork);
				break;
			case 10:
				popProvider(interruptedWork.type);
				break;
			case 22:
			case 23:
				popSuspenseHandler(interruptedWork);
				popHiddenContext();
				null !== current && pop(resumedCache);
				break;
			case 24: popProvider(CacheContext);
		}
	}
	function commitHookEffectListMount(flags, finishedWork) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						lastEffect = void 0;
						var create = updateQueue.create, inst = updateQueue.inst;
						lastEffect = create();
						inst.destroy = lastEffect;
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						var inst = updateQueue.inst, destroy = inst.destroy;
						if (void 0 !== destroy) {
							inst.destroy = void 0;
							lastEffect = finishedWork;
							var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
							try {
								destroy_();
							} catch (error) {
								captureCommitPhaseError(lastEffect, nearestMountedAncestor, error);
							}
						}
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitClassCallbacks(finishedWork) {
		var updateQueue = finishedWork.updateQueue;
		if (null !== updateQueue) {
			var instance = finishedWork.stateNode;
			try {
				commitCallbacks(updateQueue, instance);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
		instance.props = resolveClassComponentProps(current.type, current.memoizedProps);
		instance.state = current.memoizedState;
		try {
			instance.componentWillUnmount();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyAttachRef(current, nearestMountedAncestor) {
		try {
			var ref = current.ref;
			if (null !== ref) {
				switch (current.tag) {
					case 26:
					case 27:
					case 5:
						var instanceToUse = current.stateNode;
						break;
					case 30:
						var instance = current.stateNode, name = getViewTransitionName(current.memoizedProps, instance);
						if (null === instance.ref || instance.ref.name !== name) instance.ref = createViewTransitionInstance(name);
						instanceToUse = instance.ref;
						break;
					case 7:
						if (null === current.stateNode) {
							var fragmentInstance = new FragmentInstance(current);
							traverseVisibleInstancesAndTextInstances(current.child, !1, addFragmentHandleToFiber, fragmentInstance, void 0, void 0);
							current.stateNode = fragmentInstance;
						}
						instanceToUse = current.stateNode;
						break;
					default: instanceToUse = current.stateNode;
				}
				"function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
			}
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyDetachRef(current, nearestMountedAncestor) {
		var ref = current.ref, refCleanup = current.refCleanup;
		if (null !== ref) if ("function" === typeof refCleanup) try {
			refCleanup();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		} finally {
			current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
		}
		else if ("function" === typeof ref) try {
			ref(null);
		} catch (error$148) {
			captureCommitPhaseError(current, nearestMountedAncestor, error$148);
		}
		else ref.current = null;
	}
	function commitNewChildToFragmentInstances(fiber, parentFragmentInstances) {
		if ((5 === fiber.tag || 27 === fiber.tag || 6 === fiber.tag) && null === fiber.alternate && null !== parentFragmentInstances) for (var i = 0; i < parentFragmentInstances.length; i++) commitNewChildToFragmentInstance(fiber.stateNode, parentFragmentInstances[i]);
	}
	function commitFragmentInstanceInsertionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && commitNewChildToFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function commitFragmentInstanceDeletionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && deleteChildFromFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function isFragmentInstanceHostBoundary(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 27 === fiber.tag;
	}
	function isFragmentInstanceParent(fiber) {
		return fiber && 7 === fiber.tag && null !== fiber.stateNode;
	}
	function commitHostMount(finishedWork) {
		var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
		try {
			a: switch (type) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					props.autoFocus && instance.focus();
					break a;
				case "img": props.src ? instance.src = props.src : props.srcSet && (instance.srcset = props.srcSet);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHostUpdate(finishedWork, newProps, oldProps) {
		try {
			var domElement = finishedWork.stateNode;
			updateProperties(domElement, finishedWork.type, oldProps, newProps);
			domElement[internalPropsKey] = newProps;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function isHostParent(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 26 === fiber.tag || 27 === fiber.tag && isSingletonScope(fiber.type) || 4 === fiber.tag;
	}
	function getHostSibling(fiber) {
		a: for (;;) {
			for (; null === fiber.sibling;) {
				if (null === fiber.return || isHostParent(fiber.return)) return null;
				fiber = fiber.return;
			}
			fiber.sibling.return = fiber.return;
			for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag;) {
				if (27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
				if (fiber.flags & 2) continue a;
				if (null === fiber.child || 4 === fiber.tag) continue a;
				else fiber.child.return = fiber, fiber = fiber.child;
			}
			if (!(fiber.flags & 2)) return fiber.stateNode;
		}
	}
	function insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? (9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent).insertBefore(tag, before) : (before = 9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent, before.appendChild(tag), parent = parent._reactRootContainer, null !== parent && void 0 !== parent || null !== before.onclick || (before.onclick = noop$1)), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode, before = null)), node = node.child, null !== node)) for (insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? parent.insertBefore(tag, before) : parent.appendChild(tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode)), node = node.child, null !== node)) for (insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function commitHostSingletonAcquisition(finishedWork) {
		var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
		try {
			for (var type = finishedWork.type, attributes = singleton.attributes; attributes.length;) singleton.removeAttributeNode(attributes[0]);
			setInitialProperties(singleton, type, props);
			singleton[internalInstanceKey] = finishedWork;
			singleton[internalPropsKey] = props;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	var shouldStartViewTransition = !1;
	var appearingViewTransitions = null;
	function trackEnterViewTransitions(placement) {
		if (30 === placement.tag || 0 !== (placement.subtreeFlags & 33554432)) shouldStartViewTransition = !0;
	}
	var viewTransitionCancelableChildren = null;
	function pushViewTransitionCancelableScope() {
		var prevChildren = viewTransitionCancelableChildren;
		viewTransitionCancelableChildren = null;
		return prevChildren;
	}
	var viewTransitionHostInstanceIdx = 0;
	function applyViewTransitionToHostInstances(fiber, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		viewTransitionHostInstanceIdx = 0;
		return applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
	}
	function applyViewTransitionToHostInstancesRecursive(child, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== collectMeasurements) {
					var measurement = measureInstance(instance);
					collectMeasurements.push(measurement);
					measurement.view && (inViewport = !0);
				} else inViewport || measureInstance(instance).view && (inViewport = !0);
				shouldStartViewTransition = !0;
				applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? name : name + "_" + viewTransitionHostInstanceIdx, className);
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function restoreViewTransitionOnHostInstances(child, stopAtNestedViewTransitions) {
		for (; null !== child;) {
			if (5 === child.tag) restoreViewTransitionName(child.stateNode, child.memoizedProps);
			else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
			child = child.sibling;
		}
	}
	function commitAppearingPairViewTransitions(placement) {
		if (0 !== (placement.subtreeFlags & 18874368)) for (placement = placement.child; null !== placement;) {
			if (22 !== placement.tag || null === placement.memoizedState) {
				if (commitAppearingPairViewTransitions(placement), 30 === placement.tag && 0 !== (placement.flags & 18874368) && placement.stateNode.paired) {
					var props = placement.memoizedProps;
					if (null == props.name || "auto" === props.name) throw Error(formatProdErrorMessage(544));
					var name = props.name;
					props = getViewTransitionClassName(props.default, props.share);
					"none" !== props && (applyViewTransitionToHostInstances(placement, name, props, null, !1) || restoreViewTransitionOnHostInstances(placement.child, !1));
				}
			}
			placement = placement.sibling;
		}
	}
	function commitEnterViewTransitions(placement, gesture) {
		if (30 === placement.tag) {
			var state = placement.stateNode, props = placement.memoizedProps, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
			"none" !== className ? applyViewTransitionToHostInstances(placement, name, className, null, !1) ? (commitAppearingPairViewTransitions(placement), state.paired || gesture || scheduleViewTransitionEvent(placement, props.onEnter)) : restoreViewTransitionOnHostInstances(placement.child, !1) : commitAppearingPairViewTransitions(placement);
		} else if (0 !== (placement.subtreeFlags & 33554432)) for (placement = placement.child; null !== placement;) commitEnterViewTransitions(placement, gesture), placement = placement.sibling;
		else commitAppearingPairViewTransitions(placement);
	}
	function commitDeletedPairViewTransitions(deletion) {
		if (null !== appearingViewTransitions && 0 !== appearingViewTransitions.size) {
			var pairs = appearingViewTransitions;
			if (0 !== (deletion.subtreeFlags & 18874368)) for (deletion = deletion.child; null !== deletion;) {
				if (22 !== deletion.tag || null === deletion.memoizedState) {
					if (30 === deletion.tag && 0 !== (deletion.flags & 18874368)) {
						var props = deletion.memoizedProps, name = props.name;
						if (null != name && "auto" !== name) {
							var pair = pairs.get(name);
							if (void 0 !== pair) {
								var className = getViewTransitionClassName(props.default, props.share);
								"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, scheduleViewTransitionEvent(deletion, props.onShare)) : restoreViewTransitionOnHostInstances(deletion.child, !1));
								pairs.delete(name);
								if (0 === pairs.size) break;
							}
						}
					}
					commitDeletedPairViewTransitions(deletion);
				}
				deletion = deletion.sibling;
			}
		}
	}
	function commitExitViewTransitions(deletion) {
		if (30 === deletion.tag) {
			var props = deletion.memoizedProps, name = getViewTransitionName(props, deletion.stateNode), pair = null !== appearingViewTransitions ? appearingViewTransitions.get(name) : void 0, className = getViewTransitionClassName(props.default, void 0 !== pair ? props.share : props.exit);
			"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? void 0 !== pair ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, appearingViewTransitions.delete(name), scheduleViewTransitionEvent(deletion, props.onShare)) : scheduleViewTransitionEvent(deletion, props.onExit) : restoreViewTransitionOnHostInstances(deletion.child, !1));
			null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
		} else if (0 !== (deletion.subtreeFlags & 33554432)) for (deletion = deletion.child; null !== deletion;) commitExitViewTransitions(deletion), deletion = deletion.sibling;
		else null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
	}
	function commitNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, name = getViewTransitionName(props, changedParent.stateNode);
				props = getViewTransitionClassName(props.default, props.update);
				changedParent.flags &= -5;
				"none" !== props && applyViewTransitionToHostInstances(changedParent, name, props, changedParent.memoizedState = [], !1);
			} else 0 !== (changedParent.subtreeFlags & 33554432) && commitNestedViewTransitions(changedParent);
			changedParent = changedParent.sibling;
		}
	}
	function restorePairedViewTransitions(parent) {
		if (0 !== (parent.subtreeFlags & 18874368)) for (parent = parent.child; null !== parent;) {
			if (22 !== parent.tag || null === parent.memoizedState) {
				if (30 === parent.tag && 0 !== (parent.flags & 18874368)) {
					var instance = parent.stateNode;
					null !== instance.paired && (instance.paired = null, restoreViewTransitionOnHostInstances(parent.child, !1));
				}
				restorePairedViewTransitions(parent);
			}
			parent = parent.sibling;
		}
	}
	function restoreEnterOrExitViewTransitions(fiber) {
		if (30 === fiber.tag) fiber.stateNode.paired = null, restoreViewTransitionOnHostInstances(fiber.child, !1), restorePairedViewTransitions(fiber);
		else if (0 !== (fiber.subtreeFlags & 33554432)) for (fiber = fiber.child; null !== fiber;) restoreEnterOrExitViewTransitions(fiber), fiber = fiber.sibling;
		else restorePairedViewTransitions(fiber);
	}
	function restoreNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) 30 === changedParent.tag ? restoreViewTransitionOnHostInstances(changedParent.child, !1) : 0 !== (changedParent.subtreeFlags & 33554432) && restoreNestedViewTransitions(changedParent), changedParent = changedParent.sibling;
	}
	function measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== previousMeasurements && viewTransitionHostInstanceIdx < previousMeasurements.length) {
					var previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx], nextMeasurement = measureInstance(instance);
					if (previousMeasurement.view || nextMeasurement.view) inViewport = !0;
					var JSCompiler_temp;
					if (JSCompiler_temp = 0 === (parentViewTransition.flags & 4)) if (nextMeasurement.clip) JSCompiler_temp = !0;
					else {
						JSCompiler_temp = previousMeasurement.rect;
						var newRect = nextMeasurement.rect;
						JSCompiler_temp = JSCompiler_temp.y !== newRect.y || JSCompiler_temp.x !== newRect.x || JSCompiler_temp.height !== newRect.height || JSCompiler_temp.width !== newRect.width;
					}
					JSCompiler_temp && (parentViewTransition.flags |= 4);
					nextMeasurement.abs ? nextMeasurement = !previousMeasurement.abs : (previousMeasurement = previousMeasurement.rect, nextMeasurement = nextMeasurement.rect, nextMeasurement = previousMeasurement.height !== nextMeasurement.height || previousMeasurement.width !== nextMeasurement.width);
					nextMeasurement && (parentViewTransition.flags |= 32);
				} else parentViewTransition.flags |= 32;
				0 !== (parentViewTransition.flags & 4) && applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
				inViewport && 0 !== (parentViewTransition.flags & 4) || (null === viewTransitionCancelableChildren && (viewTransitionCancelableChildren = []), viewTransitionCancelableChildren.push(instance, 0 === viewTransitionHostInstanceIdx ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, child.memoizedProps));
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions ? parentViewTransition.flags |= child.flags & 32 : measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function measureNestedViewTransitions(changedParent, gesture) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, state = changedParent.stateNode, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, props.update);
				if (gesture) {
					state = state.clones;
					var previousMeasurements = null === state ? null : state.map(measureClonedInstance);
				} else previousMeasurements = changedParent.memoizedState, changedParent.memoizedState = null;
				state = changedParent;
				var child = changedParent.child;
				viewTransitionHostInstanceIdx = 0;
				name = measureViewTransitionHostInstancesRecursive(state, child, name, name, className, previousMeasurements, !1);
				0 !== (changedParent.flags & 4) && name && (gesture || scheduleViewTransitionEvent(changedParent, props.onUpdate));
			} else 0 !== (changedParent.subtreeFlags & 33554432) && measureNestedViewTransitions(changedParent, gesture);
			changedParent = changedParent.sibling;
		}
	}
	var offscreenSubtreeIsHidden = !1;
	var offscreenSubtreeWasHidden = !1;
	var offscreenDirectParentIsHidden = !1;
	var needsFormReset = !1;
	var PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set;
	var nextEffect = null;
	var viewTransitionContextChanged = !1;
	var inUpdateViewTransition = !1;
	var rootViewTransitionAffected = !1;
	var rootViewTransitionNameCanceled = !1;
	function commitBeforeMutationEffects(root, firstChild, committedLanes) {
		root = root.containerInfo;
		eventsEnabled = _enabled;
		root = getActiveElementDeep(root);
		if (hasSelectionCapabilities(root)) {
			if ("selectionStart" in root) var JSCompiler_temp = {
				start: root.selectionStart,
				end: root.selectionEnd
			};
			else a: {
				JSCompiler_temp = (JSCompiler_temp = root.ownerDocument) && JSCompiler_temp.defaultView || window;
				var selection = JSCompiler_temp.getSelection && JSCompiler_temp.getSelection();
				if (selection && 0 !== selection.rangeCount) {
					JSCompiler_temp = selection.anchorNode;
					var anchorOffset = selection.anchorOffset, focusNode = selection.focusNode;
					selection = selection.focusOffset;
					try {
						JSCompiler_temp.nodeType, focusNode.nodeType;
					} catch (e$21) {
						JSCompiler_temp = null;
						break a;
					}
					var length = 0, start = -1, end = -1, indexWithinAnchor = 0, indexWithinFocus = 0, node = root, parentNode = null;
					b: for (;;) {
						for (var next;;) {
							node !== JSCompiler_temp || 0 !== anchorOffset && 3 !== node.nodeType || (start = length + anchorOffset);
							node !== focusNode || 0 !== selection && 3 !== node.nodeType || (end = length + selection);
							3 === node.nodeType && (length += node.nodeValue.length);
							if (null === (next = node.firstChild)) break;
							parentNode = node;
							node = next;
						}
						for (;;) {
							if (node === root) break b;
							parentNode === JSCompiler_temp && ++indexWithinAnchor === anchorOffset && (start = length);
							parentNode === focusNode && ++indexWithinFocus === selection && (end = length);
							if (null !== (next = node.nextSibling)) break;
							node = parentNode;
							parentNode = node.parentNode;
						}
						node = next;
					}
					JSCompiler_temp = -1 === start || -1 === end ? null : {
						start,
						end
					};
				} else JSCompiler_temp = null;
			}
			JSCompiler_temp = JSCompiler_temp || {
				start: 0,
				end: 0
			};
		} else JSCompiler_temp = null;
		selectionInformation = {
			focusedElem: root,
			selectionRange: JSCompiler_temp
		};
		_enabled = !1;
		committedLanes = (committedLanes & 335544064) === committedLanes;
		nextEffect = firstChild;
		for (firstChild = committedLanes ? 9270 : 1024; null !== nextEffect;) {
			root = nextEffect;
			if (committedLanes && (JSCompiler_temp = root.deletions, null !== JSCompiler_temp)) for (anchorOffset = 0; anchorOffset < JSCompiler_temp.length; anchorOffset++) committedLanes && commitExitViewTransitions(JSCompiler_temp[anchorOffset]);
			if (null === root.alternate && 0 !== (root.flags & 2)) committedLanes && trackEnterViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes);
			else {
				if (22 === root.tag) {
					if (JSCompiler_temp = root.alternate, null !== root.memoizedState) {
						null !== JSCompiler_temp && null === JSCompiler_temp.memoizedState && committedLanes && commitExitViewTransitions(JSCompiler_temp);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					} else if (null !== JSCompiler_temp && null !== JSCompiler_temp.memoizedState) {
						committedLanes && trackEnterViewTransitions(root);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					}
				}
				JSCompiler_temp = root.child;
				0 !== (root.subtreeFlags & firstChild) && null !== JSCompiler_temp ? (JSCompiler_temp.return = root, nextEffect = JSCompiler_temp) : (committedLanes && commitNestedViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes));
			}
		}
		appearingViewTransitions = null;
	}
	function commitBeforeMutationEffects_complete(isViewTransitionEligible$jscomp$0) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect, isViewTransitionEligible = isViewTransitionEligible$jscomp$0, current = fiber.alternate, flags = fiber.flags;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (0 !== (flags & 1024) && null !== current) {
						isViewTransitionEligible = void 0;
						flags = current.memoizedProps;
						current = current.memoizedState;
						var instance = fiber.stateNode;
						try {
							var resolvedPrevProps = resolveClassComponentProps(fiber.type, flags);
							isViewTransitionEligible = instance.getSnapshotBeforeUpdate(resolvedPrevProps, current);
							instance.__reactInternalSnapshotBeforeUpdate = isViewTransitionEligible;
						} catch (error) {
							captureCommitPhaseError(fiber, fiber.return, error);
						}
					}
					break;
				case 3:
					if (0 !== (flags & 1024)) {
						if (current = fiber.stateNode.containerInfo, isViewTransitionEligible = current.nodeType, 9 === isViewTransitionEligible) clearContainerSparingly(current);
						else if (1 === isViewTransitionEligible) switch (current.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								clearContainerSparingly(current);
								break;
							default: current.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					isViewTransitionEligible && null !== current && (isViewTransitionEligible = getViewTransitionName(current.memoizedProps, current.stateNode), flags = fiber.memoizedProps, flags = getViewTransitionClassName(flags.default, flags.update), "none" !== flags && applyViewTransitionToHostInstances(current, isViewTransitionEligible, flags, current.memoizedState = [], !0));
					break;
				default: if (0 !== (flags & 1024)) throw Error(formatProdErrorMessage(163));
			}
			current = fiber.sibling;
			if (null !== current) {
				current.return = fiber.return;
				nextEffect = current;
				break;
			}
			nextEffect = fiber.return;
		}
	}
	function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitHookEffectListMount(5, finishedWork);
				break;
			case 1:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 4) if (finishedRoot = finishedWork.stateNode, null === current) try {
					finishedRoot.componentDidMount();
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				else {
					var prevProps = resolveClassComponentProps(finishedWork.type, current.memoizedProps);
					current = current.memoizedState;
					try {
						finishedRoot.componentDidUpdate(prevProps, current, finishedRoot.__reactInternalSnapshotBeforeUpdate);
					} catch (error$146) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error$146);
					}
				}
				flags & 64 && commitClassCallbacks(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 64 && (finishedRoot = finishedWork.updateQueue, null !== finishedRoot)) {
					current = null;
					if (null !== finishedWork.child) switch (finishedWork.child.tag) {
						case 27:
						case 5:
							current = finishedWork.child.stateNode;
							break;
						case 1: current = finishedWork.child.stateNode;
					}
					try {
						commitCallbacks(finishedRoot, current);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 27: null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
			case 26:
			case 5:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				null === current && flags & 4 && commitHostMount(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 12:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				break;
			case 31:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
				break;
			case 13:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
				flags & 64 && (finishedRoot = finishedWork.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot && (finishedWork = retryDehydratedSuspenseBoundary.bind(null, finishedWork), registerSuspenseInstanceRetry(finishedRoot, finishedWork))));
				break;
			case 22:
				flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
				if (!flags) {
					var newOffscreenSubtreeWasHidden = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
					current = offscreenSubtreeIsHidden;
					prevProps = offscreenSubtreeWasHidden;
					offscreenSubtreeIsHidden = flags;
					(offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden) && !prevProps ? (flags = 2, 0 !== (finishedWork.subtreeFlags & 8772) && (flags |= 1), recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, flags)) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					offscreenSubtreeIsHidden = current;
					offscreenSubtreeWasHidden = prevProps;
				}
				break;
			case 30:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 7: flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
			default: recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
		}
	}
	function hideOrUnhideAllChildren(parentFiber, isHidden) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) hideOrUnhideAllChildrenOnFiber(parentFiber, isHidden), parentFiber = parentFiber.sibling;
	}
	function hideOrUnhideAllChildrenOnFiber(fiber, isHidden) {
		switch (fiber.tag) {
			case 5:
			case 26:
				try {
					var instance = fiber.stateNode;
					if (isHidden) {
						var style = instance.style;
						"function" === typeof style.setProperty ? style.setProperty("display", "none", "important") : style.display = "none";
					} else {
						var instance$jscomp$0 = fiber.stateNode, styleProp = fiber.memoizedProps.style, display = void 0 !== styleProp && null !== styleProp && styleProp.hasOwnProperty("display") ? styleProp.display : null;
						instance$jscomp$0.style.display = null == display || "boolean" === typeof display ? "" : ("" + display).trim();
					}
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				hideOrUnhideNearestPortals(fiber, isHidden);
				break;
			case 6:
				try {
					fiber.stateNode.nodeValue = isHidden ? "" : fiber.memoizedProps, viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 18:
				try {
					var instance$jscomp$1 = fiber.stateNode;
					isHidden ? hideOrUnhideDehydratedBoundary(instance$jscomp$1, !0) : hideOrUnhideDehydratedBoundary(fiber.stateNode, !1);
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 22:
			case 23:
				null === fiber.memoizedState && hideOrUnhideAllChildren(fiber, isHidden);
				break;
			default: hideOrUnhideAllChildren(fiber, isHidden);
		}
	}
	function hideOrUnhideNearestPortals(parentFiber, isHidden$jscomp$0) {
		if (parentFiber.subtreeFlags & 67108864) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			a: {
				var fiber = parentFiber, isHidden = isHidden$jscomp$0;
				switch (fiber.tag) {
					case 4:
						hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
						break a;
					case 22:
						null === fiber.memoizedState && hideOrUnhideNearestPortals(fiber, isHidden);
						break a;
					default: hideOrUnhideNearestPortals(fiber, isHidden);
				}
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function detachFiberAfterEffects(fiber) {
		var alternate = fiber.alternate;
		null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
		fiber.child = null;
		fiber.deletions = null;
		fiber.sibling = null;
		5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
		fiber.stateNode = null;
		fiber.return = null;
		fiber.dependencies = null;
		fiber.memoizedProps = null;
		fiber.memoizedState = null;
		fiber.pendingProps = null;
		fiber.stateNode = null;
		fiber.updateQueue = null;
	}
	var hostParent = null;
	var hostParentIsContainer = !1;
	function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
		for (parent = parent.child; null !== parent;) commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
	}
	function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
		if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount) try {
			injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
		} catch (err) {}
		switch (deletedFiber.tag) {
			case 26:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				deletedFiber.memoizedState ? deletedFiber.memoizedState.count-- : deletedFiber.stateNode && !offscreenSubtreeWasHidden && (deletedFiber = deletedFiber.stateNode, deletedFiber.parentNode.removeChild(deletedFiber));
				break;
			case 27:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				commitFragmentInstanceDeletionEffects(deletedFiber);
				var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
				isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = !1);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				releaseSingletonInstance(deletedFiber.stateNode, deletedFiber.type, deletedFiber.memoizedProps);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 5: offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor), commitFragmentInstanceDeletionEffects(deletedFiber);
			case 6:
				6 === deletedFiber.tag && commitFragmentInstanceDeletionEffects(deletedFiber);
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = null;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				if (null !== hostParent) if (hostParentIsContainer) try {
					(9 === hostParent.nodeType ? hostParent.body : "HTML" === hostParent.nodeName ? hostParent.ownerDocument.body : hostParent).removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				else try {
					hostParent.removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				break;
			case 18:
				null !== hostParent && (hostParentIsContainer ? (finishedRoot = hostParent, clearHydrationBoundary(9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, deletedFiber.stateNode), retryIfBlockedOn(finishedRoot)) : clearHydrationBoundary(hostParent, deletedFiber.stateNode));
				break;
			case 4:
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = deletedFiber.stateNode.containerInfo;
				hostParentIsContainer = !0;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
				offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 1:
				offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, prevHostParent));
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 21:
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 22:
				offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				offscreenSubtreeWasHidden = prevHostParent;
				break;
			case 30:
				safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 7:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			default: recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
		}
	}
	function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
			finishedRoot = finishedRoot.dehydrated;
			try {
				retryIfBlockedOn(finishedRoot);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot)))) try {
			retryIfBlockedOn(finishedRoot);
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function getRetryCache(finishedWork) {
		switch (finishedWork.tag) {
			case 31:
			case 13:
			case 19:
				var retryCache = finishedWork.stateNode;
				null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
				return retryCache;
			case 22: return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
			default: throw Error(formatProdErrorMessage(435, finishedWork.tag));
		}
	}
	function attachSuspenseRetryListeners(finishedWork, wakeables) {
		var retryCache = getRetryCache(finishedWork);
		wakeables.forEach(function(wakeable) {
			if (!retryCache.has(wakeable)) {
				retryCache.add(wakeable);
				var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
				wakeable.then(retry, retry);
			}
		});
	}
	function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber, lanes) {
		var deletions = parentFiber.deletions;
		if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
			var childToDelete = deletions[i], root = root$jscomp$0, returnFiber = parentFiber, parent = returnFiber;
			a: for (; null !== parent;) {
				switch (parent.tag) {
					case 27:
						if (isSingletonScope(parent.type)) {
							hostParent = parent.stateNode;
							hostParentIsContainer = !1;
							break a;
						}
						break;
					case 5:
						hostParent = parent.stateNode;
						hostParentIsContainer = !1;
						break a;
					case 3:
					case 4:
						hostParent = parent.stateNode.containerInfo;
						hostParentIsContainer = !0;
						break a;
				}
				parent = parent.return;
			}
			if (null === hostParent) throw Error(formatProdErrorMessage(160));
			commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
			hostParent = null;
			hostParentIsContainer = !1;
			root = childToDelete.alternate;
			null !== root && (root.return = null);
			childToDelete.return = null;
		}
		if (parentFiber.subtreeFlags & 13886) for (parentFiber = parentFiber.child; null !== parentFiber;) commitMutationEffectsOnFiber(parentFiber, root$jscomp$0, lanes), parentFiber = parentFiber.sibling;
	}
	var currentHoistableRoot = null;
	function commitMutationEffectsOnFiber(finishedWork, root, lanes) {
		var current = finishedWork.alternate, flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (flags & 4 && (current = finishedWork.updateQueue, current = null !== current ? current.events : null, null !== current)) for (var ii = 0; ii < current.length; ii++) {
					var _eventPayloads$ii2 = current[ii];
					_eventPayloads$ii2.ref.impl = _eventPayloads$ii2.nextImpl;
				}
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
				break;
			case 1:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (root = finishedWork.callbacks, null !== root && (lanes = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === lanes ? root : lanes.concat(root))));
				break;
			case 26:
				ii = currentHoistableRoot;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (flags & 4) if (flags = null !== current ? current.memoizedState : null, lanes = finishedWork.memoizedState, null === current) if (null === lanes) if (null === finishedWork.stateNode) if (offscreenSubtreeIsHidden) finishedWork.stateNode = createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork);
				else {
					a: {
						root = finishedWork.type;
						lanes = finishedWork.memoizedProps;
						flags = ii.ownerDocument || ii;
						b: switch (root) {
							case "title":
								current = flags.getElementsByTagName("title")[0];
								if (!current || current[internalHoistableMarker] || current[internalInstanceKey] || "http://www.w3.org/2000/svg" === current.namespaceURI || current.hasAttribute("itemprop")) current = flags.createElement(root), flags.head.insertBefore(current, flags.querySelector("head > title"));
								setInitialProperties(current, root, lanes);
								current[internalInstanceKey] = finishedWork;
								markNodeAsHoistable(current);
								root = current;
								break a;
							case "link":
								if (ii = getHydratableHoistableCache("link", "href", flags).get(root + (lanes.href || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("href") === (null == lanes.href || "" === lanes.href ? null : lanes.href) && current.getAttribute("rel") === (null == lanes.rel ? null : lanes.rel) && current.getAttribute("title") === (null == lanes.title ? null : lanes.title) && current.getAttribute("crossorigin") === (null == lanes.crossOrigin ? null : lanes.crossOrigin)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							case "meta":
								if (ii = getHydratableHoistableCache("meta", "content", flags).get(root + (lanes.content || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("content") === (null == lanes.content ? null : "" + lanes.content) && current.getAttribute("name") === (null == lanes.name ? null : lanes.name) && current.getAttribute("property") === (null == lanes.property ? null : lanes.property) && current.getAttribute("http-equiv") === (null == lanes.httpEquiv ? null : lanes.httpEquiv) && current.getAttribute("charset") === (null == lanes.charSet ? null : lanes.charSet)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							default: throw Error(formatProdErrorMessage(468, root));
						}
						current[internalInstanceKey] = finishedWork;
						markNodeAsHoistable(current);
						root = current;
					}
					finishedWork.stateNode = root;
				}
				else offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode);
				else finishedWork.stateNode = acquireResource(ii, lanes, finishedWork.memoizedProps);
				else flags !== lanes ? (null === flags ? (root = current.stateNode, null === root || offscreenSubtreeWasHidden || root.parentNode.removeChild(root)) : flags.count--, null === lanes ? offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : acquireResource(ii, lanes, finishedWork.memoizedProps)) : null === lanes && null !== finishedWork.stateNode && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 27:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				null !== current && flags & 4 && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 5:
				ii = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = !1;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenDirectParentIsHidden = ii;
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (finishedWork.flags & 32) {
					root = finishedWork.stateNode;
					try {
						setTextContent(root, ""), viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				flags & 4 && null != finishedWork.stateNode && (root = finishedWork.memoizedProps, commitHostUpdate(finishedWork, root, null !== current ? current.memoizedProps : root));
				flags & 1024 && (needsFormReset = !0);
				break;
			case 6:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				if (flags & 4) {
					if (null === finishedWork.stateNode) throw Error(formatProdErrorMessage(162));
					root = finishedWork.memoizedProps;
					lanes = finishedWork.stateNode;
					try {
						lanes.nodeValue = root, viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 3:
				viewTransitionMutationContext = !1;
				tagCaches = null;
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(root.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				currentHoistableRoot = ii;
				commitReconciliationEffects(finishedWork);
				if (flags & 4 && null !== current && current.memoizedState.isDehydrated) try {
					retryIfBlockedOn(root.containerInfo);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				needsFormReset && (needsFormReset = !1, recursivelyResetForms(finishedWork));
				viewTransitionMutationContext = !1;
				break;
			case 4:
				flags = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
				current = pushMutationContext();
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(finishedWork.stateNode.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				currentHoistableRoot = ii;
				viewTransitionMutationContext && inUpdateViewTransition && (rootViewTransitionAffected = !0);
				viewTransitionMutationContext = current;
				offscreenDirectParentIsHidden = flags;
				break;
			case 12:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				break;
			case 31:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 13:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 22:
				ii = null !== finishedWork.memoizedState;
				_eventPayloads$ii2 = null !== current && null !== current.memoizedState;
				var prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden, prevOffscreenDirectParentIsHidden$166 = offscreenDirectParentIsHidden;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || ii;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166 || ii;
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || _eventPayloads$ii2;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
				commitReconciliationEffects(finishedWork);
				flags & 8192 && (root = finishedWork.stateNode, root._visibility = ii ? root._visibility & -2 : root._visibility | 1, !ii || null === current || _eventPayloads$ii2 || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || (root = _eventPayloads$ii2 || offscreenSubtreeWasHidden, lanes = offscreenSubtreeIsHidden, current = offscreenSubtreeWasHidden, offscreenSubtreeIsHidden = ii || offscreenSubtreeIsHidden, offscreenSubtreeWasHidden = root, recursivelyTraverseDisappearLayoutEffects(finishedWork, 2), offscreenSubtreeIsHidden = lanes, offscreenSubtreeWasHidden = current), !ii && offscreenDirectParentIsHidden || hideOrUnhideAllChildren(finishedWork, ii));
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (lanes = root.retryQueue, null !== lanes && (root.retryQueue = null, attachSuspenseRetryListeners(finishedWork, lanes))));
				break;
			case 19:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 30:
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags = pushMutationContext();
				ii = inUpdateViewTransition;
				_eventPayloads$ii2 = (lanes & 335544064) === lanes;
				prevOffscreenSubtreeIsHidden = finishedWork.memoizedProps;
				inUpdateViewTransition = _eventPayloads$ii2 && "none" !== getViewTransitionClassName(prevOffscreenSubtreeIsHidden.default, prevOffscreenSubtreeIsHidden.update);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				_eventPayloads$ii2 && null !== current && viewTransitionMutationContext && (finishedWork.flags |= 4);
				inUpdateViewTransition = ii;
				viewTransitionMutationContext = flags;
				break;
			case 21: break;
			case 7: flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return)), current && null !== current.stateNode && (current.stateNode._fragmentFiber = finishedWork);
			default: recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork);
		}
	}
	function commitReconciliationEffects(finishedWork) {
		var flags = finishedWork.flags;
		if (flags & 2) {
			try {
				for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber;) {
					if (isHostParent(parentFiber)) {
						hostParentFiber = parentFiber;
						break;
					}
					parentFiber = parentFiber.return;
				}
				parentFiber = null;
				for (var parent = finishedWork.return; null !== parent;) {
					if (isFragmentInstanceParent(parent)) {
						var fragmentInstance = parent.stateNode;
						null === parentFiber ? parentFiber = [fragmentInstance] : parentFiber.push(fragmentInstance);
					}
					if (isFragmentInstanceHostBoundary(parent)) break;
					parent = parent.return;
				}
				var JSCompiler_inline_result = parentFiber;
				if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
				switch (hostParentFiber.tag) {
					case 27:
						var parent$jscomp$0 = hostParentFiber.stateNode;
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$jscomp$0, JSCompiler_inline_result);
						break;
					case 5:
						var parent$149 = hostParentFiber.stateNode;
						hostParentFiber.flags & 32 && (setTextContent(parent$149, ""), hostParentFiber.flags &= -33);
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$149, JSCompiler_inline_result);
						break;
					case 3:
					case 4:
						var parent$151 = hostParentFiber.stateNode.containerInfo;
						insertOrAppendPlacementNodeIntoContainer(finishedWork, getHostSibling(finishedWork), parent$151, JSCompiler_inline_result);
						break;
					default: throw Error(formatProdErrorMessage(161));
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
			finishedWork.flags &= -3;
		}
		flags & 4096 && (finishedWork.flags &= -4097);
	}
	function recursivelyResetForms(parentFiber) {
		if (parentFiber.subtreeFlags & 1024) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var fiber = parentFiber;
			recursivelyResetForms(fiber);
			5 === fiber.tag && fiber.flags & 1024 && (fiber = fiber.stateNode, _enabled = !0, fiber.reset(), _enabled = !1);
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAfterMutationEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 9270) for (parentFiber = parentFiber.child; null !== parentFiber;) commitAfterMutationEffectsOnFiber(parentFiber, root), parentFiber = parentFiber.sibling;
		else measureNestedViewTransitions(parentFiber, !1);
	}
	function commitAfterMutationEffectsOnFiber(finishedWork, root) {
		var current = finishedWork.alternate;
		if (null === current) commitEnterViewTransitions(finishedWork, !1);
		else switch (finishedWork.tag) {
			case 3:
				rootViewTransitionNameCanceled = viewTransitionContextChanged = !1;
				pushViewTransitionCancelableScope();
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
					finishedWork = viewTransitionCancelableChildren;
					if (null !== finishedWork) for (var i = 0; i < finishedWork.length; i += 3) {
						current = finishedWork[i];
						var oldName = finishedWork[i + 1];
						restoreViewTransitionName(current, finishedWork[i + 2]);
						current = current.ownerDocument.documentElement;
						null !== current && current.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + oldName + ")"
						});
					}
					finishedWork = root.containerInfo;
					finishedWork = 9 === finishedWork.nodeType ? finishedWork.documentElement : finishedWork.ownerDocument.documentElement;
					null !== finishedWork && "" === finishedWork.style.viewTransitionName && (finishedWork.style.viewTransitionName = "none", finishedWork.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), finishedWork.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					}));
					rootViewTransitionNameCanceled = !0;
				}
				viewTransitionCancelableChildren = null;
				break;
			case 5:
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				break;
			case 4:
				i = viewTransitionContextChanged;
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (rootViewTransitionAffected = !0);
				viewTransitionContextChanged = i;
				break;
			case 22:
				null === finishedWork.memoizedState && (null !== current.memoizedState ? commitEnterViewTransitions(finishedWork, !1) : recursivelyTraverseAfterMutationEffects(root, finishedWork));
				break;
			case 30:
				i = viewTransitionContextChanged;
				oldName = pushViewTransitionCancelableScope();
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (finishedWork.flags |= 4);
				var props = finishedWork.memoizedProps, state = finishedWork.stateNode;
				root = getViewTransitionName(props, state);
				state = getViewTransitionName(current.memoizedProps, state);
				var className = getViewTransitionClassName(props.default, props.update);
				"none" === className ? root = !1 : (props = current.memoizedState, current.memoizedState = null, current = finishedWork.child, viewTransitionHostInstanceIdx = 0, root = measureViewTransitionHostInstancesRecursive(finishedWork, current, root, state, className, props, !0), viewTransitionHostInstanceIdx !== (null === props ? 0 : props.length) && (finishedWork.flags |= 32));
				0 !== (finishedWork.flags & 4) && root ? (scheduleViewTransitionEvent(finishedWork, finishedWork.memoizedProps.onUpdate), viewTransitionCancelableChildren = oldName) : null !== oldName && (oldName.push.apply(oldName, viewTransitionCancelableChildren), viewTransitionCancelableChildren = oldName);
				viewTransitionContextChanged = 0 !== (finishedWork.flags & 32) ? !0 : i;
				break;
			default: recursivelyTraverseAfterMutationEffects(root, finishedWork);
		}
	}
	function recursivelyTraverseLayoutEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 8772) for (parentFiber = parentFiber.child; null !== parentFiber;) commitLayoutEffectOnFiber(root, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
	}
	function recursivelyTraverseDisappearLayoutEffects(parentFiber, layoutEffectTraversalFlags$jscomp$0) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedWork = parentFiber, layoutEffectTraversalFlags = layoutEffectTraversalFlags$jscomp$0;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 1:
					safelyDetachRef(finishedWork, finishedWork.return);
					var instance = finishedWork.stateNode;
					"function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && releaseSingletonInstance(finishedWork.stateNode, finishedWork.type, finishedWork.memoizedProps);
				case 5:
					safelyDetachRef(finishedWork, finishedWork.return);
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceDeletionEffects(finishedWork);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 6:
					commitFragmentInstanceDeletionEffects(finishedWork);
					break;
				case 26:
					safelyDetachRef(finishedWork, finishedWork.return);
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeWasHidden || instance.parentNode.removeChild(instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 30:
					safelyDetachRef(finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 7: safelyDetachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, layoutEffectTraversalFlags) {
		layoutEffectTraversalFlags = 0 !== (parentFiber.subtreeFlags & 8772) ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & -2;
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags, includeWorkInProgressEffects = 0 !== (layoutEffectTraversalFlags & 1);
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					commitHookEffectListMount(4, finishedWork);
					break;
				case 1:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					current = finishedWork;
					finishedRoot = current.stateNode;
					if ("function" === typeof finishedRoot.componentDidMount) try {
						finishedRoot.componentDidMount();
					} catch (error) {
						captureCommitPhaseError(current, current.return, error);
					}
					current = finishedWork;
					finishedRoot = current.updateQueue;
					if (null !== finishedRoot) {
						var instance = current.stateNode;
						try {
							var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
							if (null !== hiddenCallbacks) for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++) callCallback(hiddenCallbacks[finishedRoot], instance);
						} catch (error) {
							captureCommitPhaseError(current, current.return, error);
						}
					}
					includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && commitHostSingletonAcquisition(finishedWork);
				case 5:
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceInsertionEffects(finishedWork);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 6:
					commitFragmentInstanceInsertionEffects(finishedWork);
					break;
				case 26:
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeIsHidden || mountHoistable(getHoistableRoot(instance.ownerDocument), finishedWork.type, instance);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 12:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					break;
				case 31:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 13:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 30:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 7: safelyAttachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitOffscreenPassiveMountEffects(current, finishedWork) {
		var previousCache = null;
		null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
		current = null;
		null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
		current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
	}
	function commitCachePassiveMountEffect(current, finishedWork) {
		current = null;
		null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
		finishedWork = finishedWork.memoizedState.cache;
		finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
	}
	function recursivelyTraversePassiveMountEffects(root, parentFiber, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		if (parentFiber.subtreeFlags & (isViewTransitionEligible ? 10262 : 10256)) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveMountOnFiber(root, parentFiber, committedLanes, committedTransitions), parentFiber = parentFiber.sibling;
		else isViewTransitionEligible && restoreNestedViewTransitions(parentFiber);
	}
	function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		isViewTransitionEligible && null === finishedWork.alternate && null !== finishedWork.return && null !== finishedWork.return.alternate && restoreEnterOrExitViewTransitions(finishedWork);
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitHookEffectListMount(9, finishedWork);
				break;
			case 1:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 3:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				isViewTransitionEligible && rootViewTransitionNameCanceled && (finishedRoot = finishedRoot.containerInfo, finishedRoot = 9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, "root" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""), finishedRoot = finishedRoot.ownerDocument.documentElement, null !== finishedRoot && "none" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""));
				flags & 2048 && (flags = null, null !== finishedWork.alternate && (flags = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== flags && (finishedWork.refCount++, null != flags && releaseCache(flags)));
				break;
			case 12:
				if (flags & 2048) {
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags = finishedWork.stateNode;
					try {
						var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
						"function" === typeof onPostCommit && onPostCommit(id, null === finishedWork.alternate ? "mount" : "update", flags.passiveEffectDuration, -0);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				} else recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 31:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 13:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 23: break;
			case 22:
				_finishedWork$memoize2 = finishedWork.stateNode;
				id = finishedWork.alternate;
				null !== finishedWork.memoizedState ? (isViewTransitionEligible && null !== id && null === id.memoizedState && restoreEnterOrExitViewTransitions(id), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork)) : (isViewTransitionEligible && null !== id && null !== id.memoizedState && restoreEnterOrExitViewTransitions(finishedWork), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, 0 !== (finishedWork.subtreeFlags & 10256) || !1)));
				flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
				break;
			case 24:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
				break;
			case 30:
				isViewTransitionEligible && (flags = finishedWork.alternate, null !== flags && (restoreViewTransitionOnHostInstances(flags.child, !0), restoreViewTransitionOnHostInstances(finishedWork.child, !0)));
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			default: recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
		}
	}
	function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
		includeWorkInProgressEffects = includeWorkInProgressEffects && (0 !== (parentFiber.subtreeFlags & 10256) || !1);
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					commitHookEffectListMount(8, finishedWork);
					break;
				case 23: break;
				case 22:
					var instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects));
					includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 22:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	var suspenseyCommitFlag = 8192;
	function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
		if (parentFiber.subtreeFlags & suspenseyCommitFlag) for (parentFiber = parentFiber.child; null !== parentFiber;) accumulateSuspenseyCommitOnFiber(parentFiber, committedLanes, suspendedState), parentFiber = parentFiber.sibling;
	}
	function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
		switch (fiber.tag) {
			case 26:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (null !== fiber.memoizedState ? suspendResource(suspendedState, currentHoistableRoot, fiber.memoizedState, fiber.memoizedProps) : (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber)));
				break;
			case 5:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber));
				break;
			case 3:
			case 4:
				var previousHoistableRoot = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo);
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				currentHoistableRoot = previousHoistableRoot;
				break;
			case 22:
				null === fiber.memoizedState && (previousHoistableRoot = fiber.alternate, null !== previousHoistableRoot && null !== previousHoistableRoot.memoizedState ? (previousHoistableRoot = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), suspenseyCommitFlag = previousHoistableRoot) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState));
				break;
			case 30:
				if (0 !== (fiber.flags & suspenseyCommitFlag) && (previousHoistableRoot = fiber.memoizedProps.name, null != previousHoistableRoot && "auto" !== previousHoistableRoot)) {
					var state = fiber.stateNode;
					state.paired = null;
					null === appearingViewTransitions && (appearingViewTransitions = /* @__PURE__ */ new Map());
					appearingViewTransitions.set(previousHoistableRoot, state);
				}
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				break;
			default: recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
		}
	}
	function detachAlternateSiblings(parentFiber) {
		var previousFiber = parentFiber.alternate;
		if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
			previousFiber.child = null;
			do
				previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
			while (null !== parentFiber);
		}
	}
	function recursivelyTraversePassiveUnmountEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
	}
	function commitPassiveUnmountOnFiber(finishedWork) {
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 12:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 22:
				var instance = finishedWork.stateNode;
				null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			default: recursivelyTraversePassiveUnmountEffects(finishedWork);
		}
	}
	function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			deletions = parentFiber;
			switch (deletions.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, deletions, deletions.return);
					recursivelyTraverseDisconnectPassiveEffects(deletions);
					break;
				case 22:
					i = deletions.stateNode;
					i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
					break;
				default: recursivelyTraverseDisconnectPassiveEffects(deletions);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
					break;
				case 23:
				case 22:
					if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
						var cache = fiber.memoizedState.cachePool.pool;
						null != cache && cache.refCount++;
					}
					break;
				case 24: releaseCache(fiber.memoizedState.cache);
			}
			cache = fiber.child;
			if (null !== cache) cache.return = fiber, nextEffect = cache;
			else a: for (fiber = deletedSubtreeRoot; null !== nextEffect;) {
				cache = nextEffect;
				var sibling = cache.sibling, returnFiber = cache.return;
				detachFiberAfterEffects(cache);
				if (cache === fiber) {
					nextEffect = null;
					break a;
				}
				if (null !== sibling) {
					sibling.return = returnFiber;
					nextEffect = sibling;
					break a;
				}
				nextEffect = returnFiber;
			}
		}
	}
	var DefaultAsyncDispatcher = {
		getCacheForType: function(resourceType) {
			var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
			void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
			return cacheForType;
		},
		cacheSignal: function() {
			return readContext(CacheContext).controller.signal;
		}
	};
	var PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map;
	var executionContext = 0;
	var workInProgressRoot = null;
	var workInProgress = null;
	var workInProgressRootRenderLanes = 0;
	var workInProgressSuspendedReason = 0;
	var workInProgressThrownValue = null;
	var workInProgressRootDidSkipSuspendedSiblings = !1;
	var workInProgressRootIsPrerendering = !1;
	var workInProgressRootDidAttachPingListener = !1;
	var entangledRenderLanes = 0;
	var workInProgressRootExitStatus = 0;
	var workInProgressRootSkippedLanes = 0;
	var workInProgressRootInterleavedUpdatedLanes = 0;
	var workInProgressRootPingedLanes = 0;
	var workInProgressDeferredLane = 0;
	var workInProgressSuspendedRetryLanes = 0;
	var workInProgressRootConcurrentErrors = null;
	var workInProgressRootRecoverableErrors = null;
	var workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
	var globalMostRecentFallbackTime = 0;
	var globalMostRecentTransitionTime = 0;
	var workInProgressRootRenderTargetTime = 1e400;
	var workInProgressTransitions = null;
	var legacyErrorBoundariesThatAlreadyFailed = null;
	var pendingEffectsStatus = 0;
	var pendingEffectsRoot = null;
	var pendingFinishedWork = null;
	var pendingEffectsLanes = 0;
	var pendingEffectsRemainingLanes = 0;
	var pendingPassiveTransitions = null;
	var pendingRecoverableErrors = null;
	var pendingViewTransition = null;
	var pendingViewTransitionEvents = null;
	var pendingTransitionTypes = null;
	var nestedUpdateCount = 0;
	var rootWithNestedUpdates = null;
	function requestUpdateLane() {
		return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
	}
	function requestDeferredLane() {
		if (0 === workInProgressDeferredLane) if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
			var lane = nextTransitionDeferredLane;
			nextTransitionDeferredLane <<= 1;
			0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
			workInProgressDeferredLane = lane;
		} else workInProgressDeferredLane = 536870912;
		lane = suspenseHandlerStackCursor.current;
		null !== lane && (lane.flags |= 32);
		return workInProgressDeferredLane;
	}
	function scheduleViewTransitionEvent(fiber, callback) {
		if (null != callback) {
			var state = fiber.stateNode, instance = state.ref;
			null === instance && (instance = state.ref = createViewTransitionInstance(getViewTransitionName(fiber.memoizedProps, state)));
			null === pendingViewTransitionEvents && (pendingViewTransitionEvents = []);
			pendingViewTransitionEvents.push(callback.bind(null, instance));
		}
	}
	function scheduleUpdateOnFiber(root, fiber, lane) {
		if (root === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) prepareFreshStack(root, 0), markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
		markRootUpdated$1(root, lane);
		if (0 === (executionContext & 2) || root !== workInProgressRoot) root === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1)), ensureRootIsScheduled(root);
	}
	function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, !0), renderWasConcurrent = shouldTimeSlice;
		do {
			if (0 === exitStatus) {
				workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, !1);
				break;
			} else {
				forceSync = root$jscomp$0.current.alternate;
				if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
					exitStatus = renderRootSync(root$jscomp$0, lanes, !1);
					renderWasConcurrent = !1;
					continue;
				}
				if (2 === exitStatus) {
					renderWasConcurrent = lanes;
					if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent) var JSCompiler_inline_result = 0;
					else JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
					if (0 !== JSCompiler_inline_result) {
						lanes = JSCompiler_inline_result;
						a: {
							var root = root$jscomp$0;
							exitStatus = workInProgressRootConcurrentErrors;
							var wasRootDehydrated = root.current.memoizedState.isDehydrated;
							wasRootDehydrated && (prepareFreshStack(root, JSCompiler_inline_result).flags |= 256);
							JSCompiler_inline_result = renderRootSync(root, JSCompiler_inline_result, !1);
							if (2 !== JSCompiler_inline_result && 6 !== JSCompiler_inline_result) {
								if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
									root.errorRecoveryDisabledLanes |= renderWasConcurrent;
									workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
									exitStatus = 4;
									break a;
								}
								renderWasConcurrent = workInProgressRootRecoverableErrors;
								workInProgressRootRecoverableErrors = exitStatus;
								null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, renderWasConcurrent));
							}
							exitStatus = JSCompiler_inline_result;
						}
						renderWasConcurrent = !1;
						if (2 !== exitStatus) continue;
					}
				}
				if (1 === exitStatus) {
					prepareFreshStack(root$jscomp$0, 0);
					markRootSuspended(root$jscomp$0, lanes, 0, !0);
					break;
				}
				a: {
					shouldTimeSlice = root$jscomp$0;
					renderWasConcurrent = exitStatus;
					switch (renderWasConcurrent) {
						case 0:
						case 1: throw Error(formatProdErrorMessage(345));
						case 4: if ((lanes & 4194048) !== lanes && (lanes & 62914560) !== lanes) break;
						case 6:
							markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
							break a;
						case 2:
							workInProgressRootRecoverableErrors = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(formatProdErrorMessage(329));
					}
					if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
						markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
						if (0 !== getNextLanes(shouldTimeSlice, 0, !0)) break a;
						pendingEffectsLanes = lanes;
						shouldTimeSlice.timeoutHandle = scheduleTimeout(completeRootWhenReady.bind(null, shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, "Throttled", -0, 0), exitStatus);
						break a;
					}
					completeRootWhenReady(shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, null, -0, 0);
				}
			}
			break;
		} while (1);
		ensureRootIsScheduled(root$jscomp$0);
	}
	function completeRootWhenReady(root, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
		root.timeoutHandle = -1;
		var subtreeFlags = finishedWork.subtreeFlags, isViewTransitionEligible = (lanes & 335544064) === lanes;
		suspendedCommitReason = null;
		if (isViewTransitionEligible || subtreeFlags & 8192 || 16785408 === (subtreeFlags & 16785408)) {
			if (suspendedCommitReason = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: noop$1
			}, appearingViewTransitions = null, accumulateSuspenseyCommitOnFiber(finishedWork, lanes, suspendedCommitReason), isViewTransitionEligible && (subtreeFlags = suspendedCommitReason, isViewTransitionEligible = root.containerInfo, isViewTransitionEligible = (9 === isViewTransitionEligible.nodeType ? isViewTransitionEligible : isViewTransitionEligible.ownerDocument).__reactViewTransition, null != isViewTransitionEligible && (subtreeFlags.count++, subtreeFlags.waitingForViewTransition = !0, subtreeFlags = onUnsuspend.bind(subtreeFlags), isViewTransitionEligible.finished.then(subtreeFlags, subtreeFlags))), subtreeFlags = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0, subtreeFlags = waitForCommitToBeReady(suspendedCommitReason, subtreeFlags), null !== subtreeFlags) {
				pendingEffectsLanes = lanes;
				root.cancelPendingCommit = subtreeFlags(completeRoot.bind(null, root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, null, completedRenderStartTime, completedRenderEndTime));
				markRootSuspended(root, lanes, spawnedLane, !didSkipSuspendedSiblings);
				return;
			}
		}
		completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason);
	}
	function isRenderConsistentWithExternalStores(finishedWork) {
		for (var node = finishedWork;;) {
			var tag = node.tag;
			if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag))) for (var i = 0; i < tag.length; i++) {
				var check = tag[i], getSnapshot = check.getSnapshot;
				check = check.value;
				try {
					if (!objectIs(getSnapshot(), check)) return !1;
				} catch (error) {
					return !1;
				}
			}
			tag = node.child;
			if (node.subtreeFlags & 16384 && null !== tag) tag.return = node, node = tag;
			else {
				if (node === finishedWork) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === finishedWork) return !0;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
		}
		return !0;
	}
	function markRootSuspended(root, suspendedLanes, spawnedLane, didAttemptEntireTree) {
		suspendedLanes = getEntangledLanes(root, suspendedLanes);
		suspendedLanes &= ~workInProgressRootPingedLanes;
		suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
		root.suspendedLanes |= suspendedLanes;
		root.pingedLanes &= ~suspendedLanes;
		didAttemptEntireTree && (root.warmLanes |= suspendedLanes);
		didAttemptEntireTree = root.expirationTimes;
		for (var lanes = suspendedLanes; 0 < lanes;) {
			var index$6 = 31 - clz32(lanes), lane = 1 << index$6;
			didAttemptEntireTree[index$6] = -1;
			lanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
	}
	function flushSyncWork$1() {
		return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0, !1), !1) : !0;
	}
	function resetWorkInProgressStack() {
		if (null !== workInProgress) {
			if (0 === workInProgressSuspendedReason) var interruptedWork = workInProgress.return;
			else interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
			for (; null !== interruptedWork;) unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
			workInProgress = null;
		}
	}
	function prepareFreshStack(root, lanes) {
		var timeoutHandle = root.timeoutHandle;
		-1 !== timeoutHandle && (root.timeoutHandle = -1, cancelTimeout(timeoutHandle));
		timeoutHandle = root.cancelPendingCommit;
		null !== timeoutHandle && (root.cancelPendingCommit = null, timeoutHandle());
		pendingEffectsLanes = 0;
		resetWorkInProgressStack();
		workInProgressRoot = root;
		workInProgress = timeoutHandle = createWorkInProgress(root.current, null);
		workInProgressRootRenderLanes = lanes;
		workInProgressSuspendedReason = 0;
		workInProgressThrownValue = null;
		workInProgressRootDidSkipSuspendedSiblings = !1;
		workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		workInProgressRootDidAttachPingListener = !1;
		workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
		workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
		workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
		entangledRenderLanes = getEntangledLanes(root, lanes);
		finishQueueingConcurrentUpdates();
		return timeoutHandle;
	}
	function handleThrow(root, thrownValue) {
		currentlyRenderingFiber = null;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
		workInProgressThrownValue = thrownValue;
		null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current)));
	}
	function shouldRemainOnPreviousScreen() {
		var handler = suspenseHandlerStackCursor.current;
		return null === handler ? !0 : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? !0 : !1 : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : !1;
	}
	function pushDispatcher() {
		var prevDispatcher = ReactSharedInternals.H;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
	}
	function pushAsyncDispatcher() {
		var prevAsyncDispatcher = ReactSharedInternals.A;
		ReactSharedInternals.A = DefaultAsyncDispatcher;
		return prevAsyncDispatcher;
	}
	function renderDidSuspendDelayIfPossible() {
		workInProgressRootExitStatus = 4;
		workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = !0);
		0 === (workInProgressRootSkippedLanes & 0x7ffffff) && 0 === (workInProgressRootInterleavedUpdatedLanes & 0x7ffffff) || null === workInProgressRoot || markRootSuspended(workInProgressRoot, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
	}
	function renderRootSync(root, lanes, shouldYieldForPrerendering) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) workInProgressTransitions = null, prepareFreshStack(root, lanes);
		lanes = !1;
		var exitStatus = workInProgressRootExitStatus;
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
					switch (workInProgressSuspendedReason) {
						case 8:
							resetWorkInProgressStack();
							exitStatus = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							null === suspenseHandlerStackCursor.current && (lanes = !0);
							var reason = workInProgressSuspendedReason;
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
							if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
								exitStatus = 0;
								break a;
							}
							break;
						default: reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
					}
				}
				workLoopSync();
				exitStatus = workInProgressRootExitStatus;
				break;
			} catch (thrownValue$184) {
				handleThrow(root, thrownValue$184);
			}
		while (1);
		lanes && root.shellSuspendCounter++;
		lastContextDependency = currentlyRenderingFiber$1 = null;
		executionContext = prevExecutionContext;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
		return exitStatus;
	}
	function workLoopSync() {
		for (; null !== workInProgress;) performUnitOfWork(workInProgress);
	}
	function renderRootConcurrent(root, lanes) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					lanes = workInProgress;
					var thrownValue = workInProgressThrownValue;
					b: switch (workInProgressSuspendedReason) {
						case 1:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 1);
							break;
						case 2:
						case 9:
							if (isThenableResolved(thrownValue)) {
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								replaySuspendedUnitOfWork(lanes);
								break;
							}
							lanes = function() {
								2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root || (workInProgressSuspendedReason = 7);
								ensureRootIsScheduled(root);
							};
							thrownValue.then(lanes, lanes);
							break a;
						case 3:
							workInProgressSuspendedReason = 7;
							break a;
						case 4:
							workInProgressSuspendedReason = 5;
							break a;
						case 7:
							isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, lanes, thrownValue, 7));
							break;
						case 5:
							var resource = null;
							switch (workInProgress.tag) {
								case 26: resource = workInProgress.memoizedState;
								case 5:
								case 27:
									var hostFiber = workInProgress;
									if (resource ? preloadResource(resource) : hostFiber.stateNode.complete) {
										workInProgressSuspendedReason = 0;
										workInProgressThrownValue = null;
										var sibling = hostFiber.sibling;
										if (null !== sibling) workInProgress = sibling;
										else {
											var returnFiber = hostFiber.return;
											null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
										}
										break b;
									}
							}
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 5);
							break;
						case 6:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 6);
							break;
						case 8:
							resetWorkInProgressStack();
							workInProgressRootExitStatus = 6;
							break a;
						default: throw Error(formatProdErrorMessage(462));
					}
				}
				workLoopConcurrentByScheduler();
				break;
			} catch (thrownValue$186) {
				handleThrow(root, thrownValue$186);
			}
		while (1);
		lastContextDependency = currentlyRenderingFiber$1 = null;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		executionContext = prevExecutionContext;
		if (null !== workInProgress) return 0;
		workInProgressRoot = null;
		workInProgressRootRenderLanes = 0;
		finishQueueingConcurrentUpdates();
		return workInProgressRootExitStatus;
	}
	function workLoopConcurrentByScheduler() {
		for (; null !== workInProgress && !shouldYield();) performUnitOfWork(workInProgress);
	}
	function performUnitOfWork(unitOfWork) {
		var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function replaySuspendedUnitOfWork(unitOfWork) {
		var next = unitOfWork;
		var current = next.alternate;
		switch (next.tag) {
			case 15:
			case 0:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type, void 0, workInProgressRootRenderLanes);
				break;
			case 11:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type.render, next.ref, workInProgressRootRenderLanes);
				break;
			case 5:
				resetHooksOnUnwind(next);
				var fiber = next;
				fiber === hydrationParentFiber && (isHydrating ? (popToNextHostParent(fiber), 5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode)) : (popToNextHostParent(fiber), isHydrating = !0));
			default: unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
		}
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, suspendedReason) {
		lastContextDependency = currentlyRenderingFiber$1 = null;
		resetHooksOnUnwind(unitOfWork);
		thenableState$1 = null;
		thenableIndexCounter$1 = 0;
		var returnFiber = unitOfWork.return;
		try {
			if (throwException(root, returnFiber, unitOfWork, thrownValue, workInProgressRootRenderLanes)) {
				workInProgressRootExitStatus = 1;
				logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
				workInProgress = null;
				return;
			}
		} catch (error) {
			if (null !== returnFiber) throw workInProgress = returnFiber, error;
			workInProgressRootExitStatus = 1;
			logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
			workInProgress = null;
			return;
		}
		if (unitOfWork.flags & 32768) {
			if (isHydrating || 1 === suspendedReason) root = !0;
			else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912)) root = !1;
			else if (workInProgressRootDidSkipSuspendedSiblings = root = !0, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason) suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
			unwindUnitOfWork(unitOfWork, root);
		} else completeUnitOfWork(unitOfWork);
	}
	function completeUnitOfWork(unitOfWork) {
		var completedWork = unitOfWork;
		do {
			if (0 !== (completedWork.flags & 32768)) {
				unwindUnitOfWork(completedWork, workInProgressRootDidSkipSuspendedSiblings);
				return;
			}
			unitOfWork = completedWork.return;
			var next = completeWork(completedWork.alternate, completedWork, entangledRenderLanes);
			if (null !== next) {
				workInProgress = next;
				return;
			}
			completedWork = completedWork.sibling;
			if (null !== completedWork) {
				workInProgress = completedWork;
				return;
			}
			workInProgress = completedWork = unitOfWork;
		} while (null !== completedWork);
		0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
	}
	function unwindUnitOfWork(unitOfWork, skipSiblings) {
		do {
			var next = unwindWork(unitOfWork.alternate, unitOfWork);
			if (null !== next) {
				next.flags &= 32767;
				workInProgress = next;
				return;
			}
			next = unitOfWork.return;
			null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
			if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
				workInProgress = unitOfWork;
				return;
			}
			workInProgress = unitOfWork = next;
		} while (null !== unitOfWork);
		workInProgressRootExitStatus = 6;
		workInProgress = null;
	}
	function completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedState) {
		root.cancelPendingCommit = null;
		do
			flushPendingEffects();
		while (0 !== pendingEffectsStatus);
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		if (null !== finishedWork) {
			if (finishedWork === root.current) throw Error(formatProdErrorMessage(177));
			root === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
			pendingFinishedWork = finishedWork;
			pendingEffectsRoot = root;
			pendingEffectsLanes = lanes;
			pendingPassiveTransitions = transitions;
			pendingRecoverableErrors = recoverableErrors;
			commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState);
		}
	}
	function commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState) {
		var remainingLanes = finishedWork.lanes | finishedWork.childLanes;
		pendingEffectsRemainingLanes = remainingLanes;
		remainingLanes |= concurrentlyUpdatedLanes;
		markRootFinished(root, lanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes);
		pendingViewTransitionEvents = null;
		(lanes & 335544064) === lanes ? (pendingTransitionTypes = claimQueuedTransitionTypes(root), spawnedLane = 10262) : (pendingTransitionTypes = null, spawnedLane = 10256);
		0 !== (finishedWork.subtreeFlags & spawnedLane) || 0 !== (finishedWork.flags & spawnedLane) ? (root.callbackNode = null, root.callbackPriority = 0, scheduleCallback$1(NormalPriority$1, function() {
			flushPassiveEffects();
			return null;
		})) : (root.callbackNode = null, root.callbackPriority = 0);
		shouldStartViewTransition = !1;
		spawnedLane = 0 !== (finishedWork.flags & 13878);
		if (0 !== (finishedWork.subtreeFlags & 13878) || spawnedLane) {
			spawnedLane = ReactSharedInternals.T;
			ReactSharedInternals.T = null;
			updatedLanes = ReactDOMSharedInternals.p;
			ReactDOMSharedInternals.p = 2;
			suspendedRetryLanes = executionContext;
			executionContext |= 4;
			try {
				commitBeforeMutationEffects(root, finishedWork, lanes);
			} finally {
				executionContext = suspendedRetryLanes, ReactDOMSharedInternals.p = updatedLanes, ReactSharedInternals.T = spawnedLane;
			}
		}
		pendingEffectsStatus = 1;
		shouldStartViewTransition ? pendingViewTransition = startViewTransition(suspendedState, root.containerInfo, pendingTransitionTypes, flushMutationEffects, flushLayoutEffects, flushAfterMutationEffects, flushSpawnedWork, flushPassiveEffects, reportViewTransitionError, null, null) : (flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());
	}
	function reportViewTransitionError(error) {
		if (0 !== pendingEffectsStatus) (0, pendingEffectsRoot.onRecoverableError)(error, { componentStack: null });
	}
	function flushAfterMutationEffects() {
		3 === pendingEffectsStatus && (pendingEffectsStatus = 0, commitAfterMutationEffectsOnFiber(pendingFinishedWork, pendingEffectsRoot), pendingEffectsStatus = 4);
	}
	function flushMutationEffects() {
		if (1 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
			if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
				rootMutationHasEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					inUpdateViewTransition = rootViewTransitionAffected = !1;
					commitMutationEffectsOnFiber(finishedWork, root, lanes);
					lanes = selectionInformation;
					var curFocusedElem = getActiveElementDeep(root.containerInfo), priorFocusedElem = lanes.focusedElem, priorSelectionRange = lanes.selectionRange;
					if (curFocusedElem !== priorFocusedElem && priorFocusedElem && priorFocusedElem.ownerDocument && containsNode(priorFocusedElem.ownerDocument.documentElement, priorFocusedElem)) {
						if (null !== priorSelectionRange && hasSelectionCapabilities(priorFocusedElem)) {
							var start = priorSelectionRange.start, end = priorSelectionRange.end;
							void 0 === end && (end = start);
							if ("selectionStart" in priorFocusedElem) priorFocusedElem.selectionStart = start, priorFocusedElem.selectionEnd = Math.min(end, priorFocusedElem.value.length);
							else {
								var doc = priorFocusedElem.ownerDocument || document, win = doc && doc.defaultView || window;
								if (win.getSelection) {
									var selection = win.getSelection(), length = priorFocusedElem.textContent.length, start$jscomp$0 = Math.min(priorSelectionRange.start, length), end$jscomp$0 = void 0 === priorSelectionRange.end ? start$jscomp$0 : Math.min(priorSelectionRange.end, length);
									!selection.extend && start$jscomp$0 > end$jscomp$0 && (curFocusedElem = end$jscomp$0, end$jscomp$0 = start$jscomp$0, start$jscomp$0 = curFocusedElem);
									var startMarker = getNodeForCharacterOffset(priorFocusedElem, start$jscomp$0), endMarker = getNodeForCharacterOffset(priorFocusedElem, end$jscomp$0);
									if (startMarker && endMarker && (1 !== selection.rangeCount || selection.anchorNode !== startMarker.node || selection.anchorOffset !== startMarker.offset || selection.focusNode !== endMarker.node || selection.focusOffset !== endMarker.offset)) {
										var range = doc.createRange();
										range.setStart(startMarker.node, startMarker.offset);
										selection.removeAllRanges();
										start$jscomp$0 > end$jscomp$0 ? (selection.addRange(range), selection.extend(endMarker.node, endMarker.offset)) : (range.setEnd(endMarker.node, endMarker.offset), selection.addRange(range));
									}
								}
							}
						}
						doc = [];
						for (selection = priorFocusedElem; selection = selection.parentNode;) 1 === selection.nodeType && doc.push({
							element: selection,
							left: selection.scrollLeft,
							top: selection.scrollTop
						});
						"function" === typeof priorFocusedElem.focus && priorFocusedElem.focus();
						for (priorFocusedElem = 0; priorFocusedElem < doc.length; priorFocusedElem++) {
							var info = doc[priorFocusedElem];
							info.element.scrollLeft = info.left;
							info.element.scrollTop = info.top;
						}
					}
					_enabled = !!eventsEnabled;
					selectionInformation = eventsEnabled = null;
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootMutationHasEffect;
				}
			}
			root.current = finishedWork;
			pendingEffectsStatus = 2;
		}
	}
	function flushLayoutEffects() {
		if (2 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
			if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
				rootHasLayoutEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					commitLayoutEffectOnFiber(root, finishedWork.alternate, finishedWork);
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootHasLayoutEffect;
				}
			}
			pendingEffectsStatus = 3;
		}
	}
	function flushSpawnedWork() {
		if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var committedViewTransition = pendingViewTransition;
			pendingViewTransition = null;
			requestPaint();
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors, passiveSubtreeMask = (lanes & 335544064) === lanes ? 10262 : 10256;
			0 !== (finishedWork.subtreeFlags & passiveSubtreeMask) || 0 !== (finishedWork.flags & passiveSubtreeMask) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root, root.pendingLanes));
			passiveSubtreeMask = root.pendingLanes;
			0 === passiveSubtreeMask && (legacyErrorBoundariesThatAlreadyFailed = null);
			lanesToEventPriority(lanes);
			finishedWork = finishedWork.stateNode;
			if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot) try {
				injectedHook.onCommitFiberRoot(rendererID, finishedWork, void 0, 128 === (finishedWork.current.flags & 128));
			} catch (err) {}
			if (null !== recoverableErrors) {
				finishedWork = ReactSharedInternals.T;
				passiveSubtreeMask = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				ReactSharedInternals.T = null;
				try {
					for (var onRecoverableError = root.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
						var recoverableError = recoverableErrors[i];
						onRecoverableError(recoverableError.value, { componentStack: recoverableError.stack });
					}
				} finally {
					ReactSharedInternals.T = finishedWork, ReactDOMSharedInternals.p = passiveSubtreeMask;
				}
			}
			recoverableErrors = pendingViewTransitionEvents;
			onRecoverableError = pendingTransitionTypes;
			pendingTransitionTypes = null;
			if (null !== recoverableErrors && (pendingViewTransitionEvents = null, null === onRecoverableError && (onRecoverableError = []), null !== committedViewTransition)) for (recoverableError = 0; recoverableError < recoverableErrors.length; recoverableError++) finishedWork = (0, recoverableErrors[recoverableError])(onRecoverableError), void 0 !== finishedWork && committedViewTransition.finished.finally(finishedWork);
			0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
			ensureRootIsScheduled(root);
			passiveSubtreeMask = root.pendingLanes;
			0 !== (lanes & 261930) && 0 !== (passiveSubtreeMask & 42) ? root === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root) : (nestedUpdateCount = 0, rootWithNestedUpdates = null);
			flushSyncWorkAcrossRoots_impl(0, !1);
		}
	}
	function releaseRootPooledCache(root, remainingLanes) {
		0 === (root.pooledCacheLanes &= remainingLanes) && (remainingLanes = root.pooledCache, null != remainingLanes && (root.pooledCache = null, releaseCache(remainingLanes)));
	}
	function flushPendingEffects() {
		null !== pendingViewTransition && (pendingViewTransition.skipTransition(), pendingViewTransition = null);
		flushMutationEffects();
		flushLayoutEffects();
		flushSpawnedWork();
		return flushPassiveEffects();
	}
	function flushPassiveEffects() {
		if (5 !== pendingEffectsStatus) return !1;
		var root = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
		pendingEffectsRemainingLanes = 0;
		var renderPriority = lanesToEventPriority(pendingEffectsLanes), prevTransition = ReactSharedInternals.T, previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 32 > renderPriority ? 32 : renderPriority;
			ReactSharedInternals.T = null;
			renderPriority = pendingPassiveTransitions;
			pendingPassiveTransitions = null;
			var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
			pendingEffectsStatus = 0;
			pendingFinishedWork = pendingEffectsRoot = null;
			pendingEffectsLanes = 0;
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
			var prevExecutionContext = executionContext;
			executionContext |= 4;
			commitPassiveUnmountOnFiber(root$jscomp$0.current);
			commitPassiveMountOnFiber(root$jscomp$0, root$jscomp$0.current, lanes, renderPriority);
			executionContext = prevExecutionContext;
			flushSyncWorkAcrossRoots_impl(0, !1);
			if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot) try {
				injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
			} catch (err) {}
			return !0;
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition, releaseRootPooledCache(root, remainingLanes);
		}
	}
	function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
		sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
		sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
		rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
		null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
	}
	function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
		if (3 === sourceFiber.tag) captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
		else for (; null !== nearestMountedAncestor;) {
			if (3 === nearestMountedAncestor.tag) {
				captureCommitPhaseErrorOnRoot(nearestMountedAncestor, sourceFiber, error);
				break;
			} else if (1 === nearestMountedAncestor.tag) {
				var instance = nearestMountedAncestor.stateNode;
				if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
					sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
					error = createClassErrorUpdate(2);
					instance = enqueueUpdate(nearestMountedAncestor, error, 2);
					null !== instance && (initializeClassErrorUpdate(error, instance, nearestMountedAncestor, sourceFiber), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
					break;
				}
			}
			nearestMountedAncestor = nearestMountedAncestor.return;
		}
	}
	function attachPingListener(root, wakeable, lanes) {
		var pingCache = root.pingCache;
		if (null === pingCache) {
			pingCache = root.pingCache = new PossiblyWeakMap();
			var threadIDs = /* @__PURE__ */ new Set();
			pingCache.set(wakeable, threadIDs);
		} else threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
		threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = !0, threadIDs.add(lanes), root = pingSuspendedRoot.bind(null, root, wakeable, lanes), wakeable.then(root, root));
	}
	function pingSuspendedRoot(root, wakeable, pingedLanes) {
		var pingCache = root.pingCache;
		null !== pingCache && pingCache.delete(wakeable);
		root.pingedLanes |= root.suspendedLanes & pingedLanes;
		root.warmLanes &= ~pingedLanes;
		workInProgressRoot === root && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) ? prepareFreshStack(root, 0) : workInProgressRootPingedLanes |= pingedLanes : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
		ensureRootIsScheduled(root);
	}
	function retryTimedOutBoundary(boundaryFiber, retryLane) {
		0 === retryLane && (retryLane = claimNextRetryLane());
		boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
		null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
	}
	function retryDehydratedSuspenseBoundary(boundaryFiber) {
		var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
		null !== suspenseState && (retryLane = suspenseState.retryLane);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function resolveRetryWakeable(boundaryFiber, wakeable) {
		var retryLane = 0;
		switch (boundaryFiber.tag) {
			case 31:
			case 13:
				var retryCache = boundaryFiber.stateNode;
				var suspenseState = boundaryFiber.memoizedState;
				null !== suspenseState && (retryLane = suspenseState.retryLane);
				break;
			case 19:
				retryCache = boundaryFiber.stateNode;
				break;
			case 22:
				retryCache = boundaryFiber.stateNode._retryCache;
				break;
			default: throw Error(formatProdErrorMessage(314));
		}
		null !== retryCache && retryCache.delete(wakeable);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function scheduleCallback$1(priorityLevel, callback) {
		return scheduleCallback$3(priorityLevel, callback);
	}
	var firstScheduledRoot = null;
	var lastScheduledRoot = null;
	var didScheduleMicrotask = !1;
	var mightHavePendingSyncWork = !1;
	var isFlushingWork = !1;
	var currentEventTransitionLane = 0;
	function ensureRootIsScheduled(root) {
		root !== lastScheduledRoot && null === root.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root : lastScheduledRoot = lastScheduledRoot.next = root);
		mightHavePendingSyncWork = !0;
		didScheduleMicrotask || (didScheduleMicrotask = !0, scheduleImmediateRootScheduleTask());
	}
	function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
		if (!isFlushingWork && mightHavePendingSyncWork) {
			isFlushingWork = !0;
			do {
				var didPerformSomeWork = !1;
				for (var root$190 = firstScheduledRoot; null !== root$190;) {
					if (!onlyLegacy) if (0 !== syncTransitionLanes) {
						var pendingLanes = root$190.pendingLanes;
						if (0 === pendingLanes) var JSCompiler_inline_result = 0;
						else {
							var suspendedLanes = root$190.suspendedLanes, pingedLanes = root$190.pingedLanes;
							JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
							JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
							JSCompiler_inline_result = JSCompiler_inline_result & 0xc000095 ? JSCompiler_inline_result & 0xc000095 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
						}
						0 !== JSCompiler_inline_result && (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					} else JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(root$190, root$190 === workInProgressRoot ? JSCompiler_inline_result : 0, null !== root$190.cancelPendingCommit || -1 !== root$190.timeoutHandle), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root$190, JSCompiler_inline_result) || (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					root$190 = root$190.next;
				}
			} while (didPerformSomeWork);
			isFlushingWork = !1;
		}
	}
	function processRootScheduleInImmediateTask() {
		processRootScheduleInMicrotask();
	}
	function processRootScheduleInMicrotask() {
		mightHavePendingSyncWork = didScheduleMicrotask = !1;
		var syncTransitionLanes = 0;
		0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
		for (var currentTime = now(), prev = null, root = firstScheduledRoot; null !== root;) {
			var next = root.next, nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
			if (0 === nextLanes) root.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
			else if (prev = root, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3)) mightHavePendingSyncWork = !0;
			root = next;
		}
		0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes, !1);
		0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
	}
	function scheduleTaskForRootDuringMicrotask(root, currentTime) {
		for (var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes, expirationTimes = root.expirationTimes, lanes = root.pendingLanes & -62914561; 0 < lanes;) {
			var index$5 = 31 - clz32(lanes), lane = 1 << index$5, expirationTime = expirationTimes[index$5];
			if (-1 === expirationTime) {
				if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes)) expirationTimes[index$5] = computeExpirationTime(lane, currentTime);
			} else expirationTime <= currentTime && (root.expiredLanes |= lane);
			lanes &= ~lane;
		}
		currentTime = workInProgressRoot;
		suspendedLanes = workInProgressRootRenderLanes;
		suspendedLanes = getNextLanes(root, root === currentTime ? suspendedLanes : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		pingedLanes = root.callbackNode;
		if (0 === suspendedLanes || root === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root.callbackNode = null, root.callbackPriority = 0;
		if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root, suspendedLanes)) {
			currentTime = suspendedLanes & -suspendedLanes;
			if (currentTime === root.callbackPriority) return currentTime;
			null !== pingedLanes && cancelCallback$1(pingedLanes);
			switch (lanesToEventPriority(suspendedLanes)) {
				case 2:
				case 8:
					suspendedLanes = UserBlockingPriority;
					break;
				case 32:
					suspendedLanes = NormalPriority$1;
					break;
				case 268435456:
					suspendedLanes = IdlePriority;
					break;
				default: suspendedLanes = NormalPriority$1;
			}
			pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root);
			suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
			root.callbackPriority = currentTime;
			root.callbackNode = suspendedLanes;
			return currentTime;
		}
		null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
		root.callbackPriority = 2;
		root.callbackNode = null;
		return 2;
	}
	function performWorkOnRootViaSchedulerTask(root, didTimeout) {
		if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus) return root.callbackNode = null, root.callbackPriority = 0, null;
		var originalCallbackNode = root.callbackNode;
		if (flushPendingEffects() && root.callbackNode !== originalCallbackNode) return null;
		var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
		workInProgressRootRenderLanes$jscomp$0 = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
		performWorkOnRoot(root, workInProgressRootRenderLanes$jscomp$0, didTimeout);
		scheduleTaskForRootDuringMicrotask(root, now());
		return null != root.callbackNode && root.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root) : null;
	}
	function performSyncWorkOnRoot(root, lanes) {
		if (flushPendingEffects()) return null;
		performWorkOnRoot(root, lanes, !0);
	}
	function scheduleImmediateRootScheduleTask() {
		scheduleMicrotask(function() {
			0 !== (executionContext & 6) ? scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask) : processRootScheduleInMicrotask();
		});
	}
	function requestTransitionLane() {
		if (0 === currentEventTransitionLane) {
			var actionScopeLane = currentEntangledLane;
			0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
			currentEventTransitionLane = actionScopeLane;
		}
		return currentEventTransitionLane;
	}
	function coerceFormActionProp(actionProp) {
		return null == actionProp || "symbol" === typeof actionProp || "boolean" === typeof actionProp ? null : "function" === typeof actionProp ? actionProp : sanitizeURL(actionProp);
	}
	function extractEvents$1(dispatchQueue, domEventName, maybeTargetInst, nativeEvent, nativeEventTarget) {
		if ("submit" === domEventName && maybeTargetInst && maybeTargetInst.stateNode === nativeEventTarget) {
			var action = coerceFormActionProp((nativeEventTarget[internalPropsKey] || null).action), submitter = nativeEvent.submitter;
			submitter && (domEventName = (domEventName = submitter[internalPropsKey] || null) ? coerceFormActionProp(domEventName.formAction) : submitter.getAttribute("formAction"), null !== domEventName && (action = domEventName, submitter = null));
			var event = new SyntheticEvent("action", "action", null, nativeEvent, nativeEventTarget);
			dispatchQueue.push({
				event,
				listeners: [{
					instance: null,
					listener: function() {
						if (nativeEvent.defaultPrevented) {
							if (0 !== currentEventTransitionLane) {
								var formData = new FormData(nativeEventTarget, submitter);
								startHostTransition(maybeTargetInst, {
									pending: !0,
									data: formData,
									method: nativeEventTarget.method,
									action
								}, null, formData);
							}
						} else "function" === typeof action && (event.preventDefault(), formData = new FormData(nativeEventTarget, submitter), startHostTransition(maybeTargetInst, {
							pending: !0,
							data: formData,
							method: nativeEventTarget.method,
							action
						}, action, formData));
					},
					currentTarget: nativeEventTarget
				}]
			});
		}
	}
	for (var i$jscomp$inline_1667 = 0; i$jscomp$inline_1667 < simpleEventPluginEvents.length; i$jscomp$inline_1667++) {
		var eventName$jscomp$inline_1668 = simpleEventPluginEvents[i$jscomp$inline_1667];
		registerSimpleEvent(eventName$jscomp$inline_1668.toLowerCase(), "on" + (eventName$jscomp$inline_1668[0].toUpperCase() + eventName$jscomp$inline_1668.slice(1)));
	}
	registerSimpleEvent(ANIMATION_END, "onAnimationEnd");
	registerSimpleEvent(ANIMATION_ITERATION, "onAnimationIteration");
	registerSimpleEvent(ANIMATION_START, "onAnimationStart");
	registerSimpleEvent("dblclick", "onDoubleClick");
	registerSimpleEvent("focusin", "onFocus");
	registerSimpleEvent("focusout", "onBlur");
	registerSimpleEvent(TRANSITION_RUN, "onTransitionRun");
	registerSimpleEvent(TRANSITION_START, "onTransitionStart");
	registerSimpleEvent(TRANSITION_CANCEL, "onTransitionCancel");
	registerSimpleEvent(TRANSITION_END, "onTransitionEnd");
	registerDirectEvent("onMouseEnter", ["mouseout", "mouseover"]);
	registerDirectEvent("onMouseLeave", ["mouseout", "mouseover"]);
	registerDirectEvent("onPointerEnter", ["pointerout", "pointerover"]);
	registerDirectEvent("onPointerLeave", ["pointerout", "pointerover"]);
	registerTwoPhaseEvent("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
	registerTwoPhaseEvent("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
	registerTwoPhaseEvent("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]);
	registerTwoPhaseEvent("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var mediaEventTypes = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" ");
	var nonDelegatedEvents = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(mediaEventTypes));
	function processDispatchQueue(dispatchQueue, eventSystemFlags) {
		eventSystemFlags = 0 !== (eventSystemFlags & 4);
		for (var i = 0; i < dispatchQueue.length; i++) {
			var _dispatchQueue$i = dispatchQueue[i], event = _dispatchQueue$i.event;
			_dispatchQueue$i = _dispatchQueue$i.listeners;
			a: {
				var previousInstance = void 0;
				if (eventSystemFlags) for (var i$jscomp$0 = _dispatchQueue$i.length - 1; 0 <= i$jscomp$0; i$jscomp$0--) {
					var _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0], instance = _dispatchListeners$i.instance, currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
				else for (i$jscomp$0 = 0; i$jscomp$0 < _dispatchQueue$i.length; i$jscomp$0++) {
					_dispatchListeners$i = _dispatchQueue$i[i$jscomp$0];
					instance = _dispatchListeners$i.instance;
					currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
			}
		}
	}
	function listenToNonDelegatedEvent(domEventName, targetElement) {
		var JSCompiler_inline_result = targetElement[internalEventHandlersKey];
		void 0 === JSCompiler_inline_result && (JSCompiler_inline_result = targetElement[internalEventHandlersKey] = /* @__PURE__ */ new Set());
		var listenerSetKey = domEventName + "__bubble";
		JSCompiler_inline_result.has(listenerSetKey) || (addTrappedEventListener(targetElement, domEventName, 2, !1), JSCompiler_inline_result.add(listenerSetKey));
	}
	function listenToNativeEvent(domEventName, isCapturePhaseListener, target) {
		var eventSystemFlags = 0;
		isCapturePhaseListener && (eventSystemFlags |= 4);
		addTrappedEventListener(target, domEventName, eventSystemFlags, isCapturePhaseListener);
	}
	var listeningMarker = "_reactListening" + Math.random().toString(36).slice(2);
	function listenToAllSupportedEvents(rootContainerElement) {
		if (!rootContainerElement[listeningMarker]) {
			rootContainerElement[listeningMarker] = !0;
			allNativeEvents.forEach(function(domEventName) {
				"selectionchange" !== domEventName && (nonDelegatedEvents.has(domEventName) || listenToNativeEvent(domEventName, !1, rootContainerElement), listenToNativeEvent(domEventName, !0, rootContainerElement));
			});
			var ownerDocument = 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
			null === ownerDocument || ownerDocument[listeningMarker] || (ownerDocument[listeningMarker] = !0, listenToNativeEvent("selectionchange", !1, ownerDocument));
		}
	}
	function addTrappedEventListener(targetContainer, domEventName, eventSystemFlags, isCapturePhaseListener) {
		switch (getEventPriority(domEventName)) {
			case 2:
				var listenerWrapper = dispatchDiscreteEvent;
				break;
			case 8:
				listenerWrapper = dispatchContinuousEvent;
				break;
			default: listenerWrapper = dispatchEvent;
		}
		eventSystemFlags = listenerWrapper.bind(null, domEventName, eventSystemFlags, targetContainer);
		listenerWrapper = void 0;
		!passiveBrowserEventsSupported || "touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName || (listenerWrapper = !0);
		isCapturePhaseListener ? void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
			capture: !0,
			passive: listenerWrapper
		}) : targetContainer.addEventListener(domEventName, eventSystemFlags, !0) : void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, { passive: listenerWrapper }) : targetContainer.addEventListener(domEventName, eventSystemFlags, !1);
	}
	function dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, targetInst$jscomp$0, targetContainer) {
		var ancestorInst = targetInst$jscomp$0;
		if (0 === (eventSystemFlags & 1) && 0 === (eventSystemFlags & 2) && null !== targetInst$jscomp$0) a: for (;;) {
			if (null === targetInst$jscomp$0) return;
			var nodeTag = targetInst$jscomp$0.tag;
			if (3 === nodeTag || 4 === nodeTag) {
				var container = targetInst$jscomp$0.stateNode.containerInfo;
				if (container === targetContainer) break;
				if (4 === nodeTag) for (nodeTag = targetInst$jscomp$0.return; null !== nodeTag;) {
					var grandTag = nodeTag.tag;
					if ((3 === grandTag || 4 === grandTag) && nodeTag.stateNode.containerInfo === targetContainer) return;
					nodeTag = nodeTag.return;
				}
				for (; null !== container;) {
					nodeTag = getClosestInstanceFromNode(container);
					if (null === nodeTag) return;
					grandTag = nodeTag.tag;
					if (5 === grandTag || 6 === grandTag || 26 === grandTag || 27 === grandTag) {
						targetInst$jscomp$0 = ancestorInst = nodeTag;
						continue a;
					}
					container = container.parentNode;
				}
			}
			targetInst$jscomp$0 = targetInst$jscomp$0.return;
		}
		batchedUpdates$1(function() {
			var targetInst = ancestorInst, nativeEventTarget = getEventTarget(nativeEvent), dispatchQueue = [];
			a: {
				var reactName = topLevelEventsToReactNames.get(domEventName);
				if (void 0 !== reactName) {
					var SyntheticEventCtor = SyntheticEvent, reactEventType = domEventName;
					switch (domEventName) {
						case "keypress": if (0 === getEventCharCode(nativeEvent)) break a;
						case "keydown":
						case "keyup":
							SyntheticEventCtor = SyntheticKeyboardEvent;
							break;
						case "focusin":
							reactEventType = "focus";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "focusout":
							reactEventType = "blur";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "beforeblur":
						case "afterblur":
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "click": if (2 === nativeEvent.button) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							SyntheticEventCtor = SyntheticMouseEvent;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							SyntheticEventCtor = SyntheticDragEvent;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							SyntheticEventCtor = SyntheticTouchEvent;
							break;
						case ANIMATION_END:
						case ANIMATION_ITERATION:
						case ANIMATION_START:
							SyntheticEventCtor = SyntheticAnimationEvent;
							break;
						case TRANSITION_END:
							SyntheticEventCtor = SyntheticTransitionEvent;
							break;
						case "scroll":
						case "scrollend":
							SyntheticEventCtor = SyntheticUIEvent;
							break;
						case "wheel":
							SyntheticEventCtor = SyntheticWheelEvent;
							break;
						case "copy":
						case "cut":
						case "paste":
							SyntheticEventCtor = SyntheticClipboardEvent;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							SyntheticEventCtor = SyntheticPointerEvent;
							break;
						case "submit":
							SyntheticEventCtor = SyntheticSubmitEvent;
							break;
						case "toggle":
						case "beforetoggle": SyntheticEventCtor = SyntheticToggleEvent;
					}
					var inCapturePhase = 0 !== (eventSystemFlags & 4), accumulateTargetOnly = !inCapturePhase && ("scroll" === domEventName || "scrollend" === domEventName), reactEventName = inCapturePhase ? null !== reactName ? reactName + "Capture" : null : reactName;
					inCapturePhase = [];
					for (var instance = targetInst, lastHostComponent; null !== instance;) {
						var _instance = instance;
						lastHostComponent = _instance.stateNode;
						_instance = _instance.tag;
						5 !== _instance && 26 !== _instance && 27 !== _instance || null === lastHostComponent || null === reactEventName || (_instance = getListener(instance, reactEventName), null != _instance && inCapturePhase.push(createDispatchListener(instance, _instance, lastHostComponent)));
						if (accumulateTargetOnly) break;
						instance = instance.return;
					}
					0 < inCapturePhase.length && (reactName = new SyntheticEventCtor(reactName, reactEventType, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
						event: reactName,
						listeners: inCapturePhase
					}));
				}
			}
			if (0 === (eventSystemFlags & 7)) {
				a: {
					SyntheticEventCtor = "mouseover" === domEventName || "pointerover" === domEventName;
					reactName = "mouseout" === domEventName || "pointerout" === domEventName;
					if (SyntheticEventCtor && nativeEvent !== currentReplayingEvent && (reactEventType = nativeEvent.relatedTarget || nativeEvent.fromElement) && (getClosestInstanceFromNode(reactEventType) || reactEventType[internalContainerInstanceKey])) break a;
					if (reactName || SyntheticEventCtor) {
						reactEventType = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget : (SyntheticEventCtor = nativeEventTarget.ownerDocument) ? SyntheticEventCtor.defaultView || SyntheticEventCtor.parentWindow : window;
						if (reactName) {
							if (SyntheticEventCtor = nativeEvent.relatedTarget || nativeEvent.toElement, reactName = targetInst, SyntheticEventCtor = SyntheticEventCtor ? getClosestInstanceFromNode(SyntheticEventCtor) : null, null !== SyntheticEventCtor && (accumulateTargetOnly = getNearestMountedFiber(SyntheticEventCtor), inCapturePhase = SyntheticEventCtor.tag, SyntheticEventCtor !== accumulateTargetOnly || 5 !== inCapturePhase && 27 !== inCapturePhase && 6 !== inCapturePhase)) SyntheticEventCtor = null;
						} else reactName = null, SyntheticEventCtor = targetInst;
						if (reactName !== SyntheticEventCtor) {
							inCapturePhase = SyntheticMouseEvent;
							_instance = "onMouseLeave";
							reactEventName = "onMouseEnter";
							instance = "mouse";
							if ("pointerout" === domEventName || "pointerover" === domEventName) inCapturePhase = SyntheticPointerEvent, _instance = "onPointerLeave", reactEventName = "onPointerEnter", instance = "pointer";
							accumulateTargetOnly = null == reactName ? reactEventType : getNodeFromInstance(reactName);
							lastHostComponent = null == SyntheticEventCtor ? reactEventType : getNodeFromInstance(SyntheticEventCtor);
							reactEventType = new inCapturePhase(_instance, instance + "leave", reactName, nativeEvent, nativeEventTarget);
							reactEventType.target = accumulateTargetOnly;
							reactEventType.relatedTarget = lastHostComponent;
							_instance = null;
							getClosestInstanceFromNode(nativeEventTarget) === targetInst && (inCapturePhase = new inCapturePhase(reactEventName, instance + "enter", SyntheticEventCtor, nativeEvent, nativeEventTarget), inCapturePhase.target = lastHostComponent, inCapturePhase.relatedTarget = accumulateTargetOnly, _instance = inCapturePhase);
							accumulateTargetOnly = _instance;
							inCapturePhase = reactName && SyntheticEventCtor ? getLowestCommonAncestor(reactName, SyntheticEventCtor, getParent) : null;
							null !== reactName && accumulateEnterLeaveListenersForEvent(dispatchQueue, reactEventType, reactName, inCapturePhase, !1);
							null !== SyntheticEventCtor && null !== accumulateTargetOnly && accumulateEnterLeaveListenersForEvent(dispatchQueue, accumulateTargetOnly, SyntheticEventCtor, inCapturePhase, !0);
						}
					}
				}
				a: {
					reactName = targetInst ? getNodeFromInstance(targetInst) : window;
					SyntheticEventCtor = reactName.nodeName && reactName.nodeName.toLowerCase();
					if ("select" === SyntheticEventCtor || "input" === SyntheticEventCtor && "file" === reactName.type) var getTargetInstFunc = getTargetInstForChangeEvent;
					else if (isTextInputElement(reactName)) if (isInputEventSupported) getTargetInstFunc = getTargetInstForInputOrChangeEvent;
					else {
						getTargetInstFunc = getTargetInstForInputEventPolyfill;
						var handleEventFunc = handleEventsForInputEventPolyfill;
					}
					else SyntheticEventCtor = reactName.nodeName, !SyntheticEventCtor || "input" !== SyntheticEventCtor.toLowerCase() || "checkbox" !== reactName.type && "radio" !== reactName.type ? targetInst && isCustomElement(targetInst.elementType) && (getTargetInstFunc = getTargetInstForChangeEvent) : getTargetInstFunc = getTargetInstForClickEvent;
					if (getTargetInstFunc && (getTargetInstFunc = getTargetInstFunc(domEventName, targetInst))) {
						createAndAccumulateChangeEvent(dispatchQueue, getTargetInstFunc, nativeEvent, nativeEventTarget);
						break a;
					}
					handleEventFunc && handleEventFunc(domEventName, reactName, targetInst);
				}
				handleEventFunc = targetInst ? getNodeFromInstance(targetInst) : window;
				switch (domEventName) {
					case "focusin":
						if (isTextInputElement(handleEventFunc) || "true" === handleEventFunc.contentEditable) activeElement = handleEventFunc, activeElementInst = targetInst, lastSelection = null;
						break;
					case "focusout":
						lastSelection = activeElementInst = activeElement = null;
						break;
					case "mousedown":
						mouseDown = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						mouseDown = !1;
						constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
						break;
					case "selectionchange": if (skipSelectionChangeEvent) break;
					case "keydown":
					case "keyup": constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
				}
				var fallbackData;
				if (canUseCompositionEvent) b: {
					switch (domEventName) {
						case "compositionstart":
							var eventType = "onCompositionStart";
							break b;
						case "compositionend":
							eventType = "onCompositionEnd";
							break b;
						case "compositionupdate":
							eventType = "onCompositionUpdate";
							break b;
					}
					eventType = void 0;
				}
				else isComposing ? isFallbackCompositionEnd(domEventName, nativeEvent) && (eventType = "onCompositionEnd") : "keydown" === domEventName && 229 === nativeEvent.keyCode && (eventType = "onCompositionStart");
				eventType && (useFallbackCompositionData && "ko" !== nativeEvent.locale && (isComposing || "onCompositionStart" !== eventType ? "onCompositionEnd" === eventType && isComposing && (fallbackData = getData()) : (root = nativeEventTarget, startText = "value" in root ? root.value : root.textContent, isComposing = !0)), handleEventFunc = accumulateTwoPhaseListeners(targetInst, eventType), 0 < handleEventFunc.length && (eventType = new SyntheticCompositionEvent(eventType, domEventName, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: eventType,
					listeners: handleEventFunc
				}), fallbackData ? eventType.data = fallbackData : (fallbackData = getDataFromCustomEvent(nativeEvent), null !== fallbackData && (eventType.data = fallbackData))));
				if (fallbackData = canUseTextInputEvent ? getNativeBeforeInputChars(domEventName, nativeEvent) : getFallbackBeforeInputChars(domEventName, nativeEvent)) eventType = accumulateTwoPhaseListeners(targetInst, "onBeforeInput"), 0 < eventType.length && (handleEventFunc = new SyntheticCompositionEvent("onBeforeInput", "beforeinput", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: handleEventFunc,
					listeners: eventType
				}), handleEventFunc.data = fallbackData);
				extractEvents$1(dispatchQueue, domEventName, targetInst, nativeEvent, nativeEventTarget);
			}
			processDispatchQueue(dispatchQueue, eventSystemFlags);
		});
	}
	function createDispatchListener(instance, listener, currentTarget) {
		return {
			instance,
			listener,
			currentTarget
		};
	}
	function accumulateTwoPhaseListeners(targetFiber, reactName) {
		for (var captureName = reactName + "Capture", listeners = []; null !== targetFiber;) {
			var _instance2 = targetFiber, stateNode = _instance2.stateNode;
			_instance2 = _instance2.tag;
			5 !== _instance2 && 26 !== _instance2 && 27 !== _instance2 || null === stateNode || (_instance2 = getListener(targetFiber, captureName), null != _instance2 && listeners.unshift(createDispatchListener(targetFiber, _instance2, stateNode)), _instance2 = getListener(targetFiber, reactName), null != _instance2 && listeners.push(createDispatchListener(targetFiber, _instance2, stateNode)));
			if (3 === targetFiber.tag) return listeners;
			targetFiber = targetFiber.return;
		}
		return [];
	}
	function getParent(inst) {
		if (null === inst) return null;
		do
			inst = inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag);
		return inst ? inst : null;
	}
	function accumulateEnterLeaveListenersForEvent(dispatchQueue, event, target, common, inCapturePhase) {
		for (var registrationName = event._reactName, listeners = []; null !== target && target !== common;) {
			var _instance3 = target, alternate = _instance3.alternate, stateNode = _instance3.stateNode;
			_instance3 = _instance3.tag;
			if (null !== alternate && alternate === common) break;
			5 !== _instance3 && 26 !== _instance3 && 27 !== _instance3 || null === stateNode || (alternate = stateNode, inCapturePhase ? (stateNode = getListener(target, registrationName), null != stateNode && listeners.unshift(createDispatchListener(target, stateNode, alternate))) : inCapturePhase || (stateNode = getListener(target, registrationName), null != stateNode && listeners.push(createDispatchListener(target, stateNode, alternate))));
			target = target.return;
		}
		0 !== listeners.length && dispatchQueue.push({
			event,
			listeners
		});
	}
	var NORMALIZE_NEWLINES_REGEX = /\r\n?/g;
	var NORMALIZE_NULL_AND_REPLACEMENT_REGEX = /\u0000|\uFFFD/g;
	function normalizeMarkupForTextOrAttribute(markup) {
		return ("string" === typeof markup ? markup : "" + markup).replace(NORMALIZE_NEWLINES_REGEX, "\n").replace(NORMALIZE_NULL_AND_REPLACEMENT_REGEX, "");
	}
	function checkForUnmatchedText(serverText, clientText) {
		clientText = normalizeMarkupForTextOrAttribute(clientText);
		return normalizeMarkupForTextOrAttribute(serverText) === clientText ? !0 : !1;
	}
	function setProp(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "children":
				if ("string" === typeof value) "body" === tag || "textarea" === tag && "" === value || setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) "body" !== tag && setTextContent(domElement, "" + value);
				else return;
				break;
			case "className":
				setValueForKnownAttribute(domElement, "class", value);
				break;
			case "tabIndex":
				setValueForKnownAttribute(domElement, "tabindex", value);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				setValueForKnownAttribute(domElement, key, value);
				break;
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "data": if ("object" !== tag) {
				setValueForKnownAttribute(domElement, "data", value);
				break;
			}
			case "src":
			case "href":
				if ("" === value && ("a" !== tag || "href" !== key)) {
					domElement.removeAttribute(key);
					break;
				}
				if (null == value || "function" === typeof value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "action":
			case "formAction":
				if ("function" === typeof value) {
					domElement.setAttribute(key, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				} else "function" === typeof prevValue && ("formAction" === key ? ("input" !== tag && setProp(domElement, tag, "name", props.name, props, null), setProp(domElement, tag, "formEncType", props.formEncType, props, null), setProp(domElement, tag, "formMethod", props.formMethod, props, null), setProp(domElement, tag, "formTarget", props.formTarget, props, null)) : (setProp(domElement, tag, "encType", props.encType, props, null), setProp(domElement, tag, "method", props.method, props, null), setProp(domElement, tag, "target", props.target, props, null)));
				if (null == value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "multiple":
				domElement.multiple = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "muted":
				domElement.muted = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (null == value || "function" === typeof value || "boolean" === typeof value || "symbol" === typeof value) {
					domElement.removeAttribute("xlink:href");
					break;
				}
				key = sanitizeURL(value);
				domElement.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", key);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "") : domElement.removeAttribute(key);
				break;
			case "capture":
			case "download":
				!0 === value ? domElement.setAttribute(key, "") : !1 !== value && null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				null != value && "function" !== typeof value && "symbol" !== typeof value && !isNaN(value) && 1 <= value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "rowSpan":
			case "start":
				null == value || "function" === typeof value || "symbol" === typeof value || isNaN(value) ? domElement.removeAttribute(key) : domElement.setAttribute(key, value);
				break;
			case "popover":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				setValueForAttribute(domElement, "popover", value);
				break;
			case "xlinkActuate":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:actuate", value);
				break;
			case "xlinkArcrole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:arcrole", value);
				break;
			case "xlinkRole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:role", value);
				break;
			case "xlinkShow":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:show", value);
				break;
			case "xlinkTitle":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:title", value);
				break;
			case "xlinkType":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:type", value);
				break;
			case "xmlBase":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:base", value);
				break;
			case "xmlLang":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:lang", value);
				break;
			case "xmlSpace":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:space", value);
				break;
			case "is":
				setValueForAttribute(domElement, "is", value);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < key.length) || "o" !== key[0] && "O" !== key[0] || "n" !== key[1] && "N" !== key[1]) key = aliases.get(key) || key, setValueForAttribute(domElement, key, value);
			else return;
		}
		viewTransitionMutationContext = !0;
	}
	function setPropOnCustomElement(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "children":
				if ("string" === typeof value) setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) setTextContent(domElement, "" + value);
				else return;
				break;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": return;
			case "innerText":
			case "textContent": return;
			default:
				if (!registrationNameDependencies.hasOwnProperty(key)) a: {
					if ("o" === key[0] && "n" === key[1] && (props = key.endsWith("Capture"), prevValue = key.slice(2, props ? key.length - 7 : void 0), tag = domElement[internalPropsKey] || null, tag = null != tag ? tag[key] : null, "function" === typeof tag && domElement.removeEventListener(prevValue, tag, props), "function" === typeof value)) {
						"function" !== typeof tag && null !== tag && (key in domElement ? domElement[key] = null : domElement.hasAttribute(key) && domElement.removeAttribute(key));
						domElement.addEventListener(prevValue, value, props);
						break a;
					}
					viewTransitionMutationContext = !0;
					key in domElement ? domElement[key] = value : !0 === value ? domElement.setAttribute(key, "") : setValueForAttribute(domElement, key, value);
				}
				return;
		}
		viewTransitionMutationContext = !0;
	}
	function setInitialProperties(domElement, tag, props) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				var hasSrc = !1, hasSrcSet = !1, propKey;
				for (propKey in props) if (props.hasOwnProperty(propKey)) {
					var propValue = props[propKey];
					if (null != propValue) switch (propKey) {
						case "src":
							hasSrc = !0;
							break;
						case "srcSet":
							hasSrcSet = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
						default: setProp(domElement, tag, propKey, propValue, props, null);
					}
				}
				hasSrcSet && setProp(domElement, tag, "srcSet", props.srcSet, props, null);
				hasSrc && setProp(domElement, tag, "src", props.src, props, null);
				return;
			case "input":
				listenToNonDelegatedEvent("invalid", domElement);
				var defaultValue = propKey = propValue = hasSrcSet = null, checked = null, defaultChecked = null;
				for (hasSrc in props) if (props.hasOwnProperty(hasSrc)) {
					var propValue$204 = props[hasSrc];
					if (null != propValue$204) switch (hasSrc) {
						case "name":
							hasSrcSet = propValue$204;
							break;
						case "type":
							propValue = propValue$204;
							break;
						case "checked":
							checked = propValue$204;
							break;
						case "defaultChecked":
							defaultChecked = propValue$204;
							break;
						case "value":
							propKey = propValue$204;
							break;
						case "defaultValue":
							defaultValue = propValue$204;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propValue$204) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: setProp(domElement, tag, hasSrc, propValue$204, props, null);
					}
				}
				initInput(domElement, propKey, defaultValue, checked, defaultChecked, propValue, hasSrcSet, !1);
				return;
			case "select":
				listenToNonDelegatedEvent("invalid", domElement);
				hasSrc = propValue = propKey = null;
				for (hasSrcSet in props) if (props.hasOwnProperty(hasSrcSet) && (defaultValue = props[hasSrcSet], null != defaultValue)) switch (hasSrcSet) {
					case "value":
						propKey = defaultValue;
						break;
					case "defaultValue":
						propValue = defaultValue;
						break;
					case "multiple": hasSrc = defaultValue;
					default: setProp(domElement, tag, hasSrcSet, defaultValue, props, null);
				}
				tag = propKey;
				props = propValue;
				domElement.multiple = !!hasSrc;
				null != tag ? updateOptions(domElement, !!hasSrc, tag, !1) : null != props && updateOptions(domElement, !!hasSrc, props, !0);
				return;
			case "textarea":
				listenToNonDelegatedEvent("invalid", domElement);
				propKey = hasSrcSet = hasSrc = null;
				for (propValue in props) if (props.hasOwnProperty(propValue) && (defaultValue = props[propValue], null != defaultValue)) switch (propValue) {
					case "value":
						hasSrc = defaultValue;
						break;
					case "defaultValue":
						hasSrcSet = defaultValue;
						break;
					case "children":
						propKey = defaultValue;
						break;
					case "dangerouslySetInnerHTML":
						if (null != defaultValue) throw Error(formatProdErrorMessage(91));
						break;
					default: setProp(domElement, tag, propValue, defaultValue, props, null);
				}
				initTextarea(domElement, hasSrc, hasSrcSet, propKey);
				return;
			case "option":
				for (checked in props) if (props.hasOwnProperty(checked) && (hasSrc = props[checked], null != hasSrc)) switch (checked) {
					case "selected":
						domElement.selected = hasSrc && "function" !== typeof hasSrc && "symbol" !== typeof hasSrc;
						break;
					default: setProp(domElement, tag, checked, hasSrc, props, null);
				}
				return;
			case "dialog":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				listenToNonDelegatedEvent("cancel", domElement);
				listenToNonDelegatedEvent("close", domElement);
				break;
			case "iframe":
			case "object":
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "video":
			case "audio":
				for (hasSrc = 0; hasSrc < mediaEventTypes.length; hasSrc++) listenToNonDelegatedEvent(mediaEventTypes[hasSrc], domElement);
				break;
			case "image":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", domElement);
				break;
			case "embed":
			case "source":
			case "link": listenToNonDelegatedEvent("error", domElement), listenToNonDelegatedEvent("load", domElement);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (defaultChecked in props) if (props.hasOwnProperty(defaultChecked) && (hasSrc = props[defaultChecked], null != hasSrc)) switch (defaultChecked) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
					default: setProp(domElement, tag, defaultChecked, hasSrc, props, null);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (propValue$204 in props) props.hasOwnProperty(propValue$204) && (hasSrc = props[propValue$204], void 0 !== hasSrc && setPropOnCustomElement(domElement, tag, propValue$204, hasSrc, props, void 0));
				return;
			}
		}
		for (defaultValue in props) props.hasOwnProperty(defaultValue) && (hasSrc = props[defaultValue], null != hasSrc && setProp(domElement, tag, defaultValue, hasSrc, props, null));
	}
	var emptyProps = {};
	function updateProperties(domElement, tag, lastProps, nextProps) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var name = null, type = null, value = null, defaultValue = null, lastDefaultValue = null, checked = null, defaultChecked = null;
				for (propKey in lastProps) {
					var lastProp = lastProps[propKey];
					if (lastProps.hasOwnProperty(propKey) && null != lastProp) switch (propKey) {
						case "checked": break;
						case "value": break;
						case "defaultValue": lastDefaultValue = lastProp;
						default: nextProps.hasOwnProperty(propKey) || setProp(domElement, tag, propKey, null, nextProps, lastProp);
					}
				}
				for (var propKey$221 in nextProps) {
					var propKey = nextProps[propKey$221];
					lastProp = lastProps[propKey$221];
					if (nextProps.hasOwnProperty(propKey$221) && (null != propKey || null != lastProp)) switch (propKey$221) {
						case "type":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							type = propKey;
							break;
						case "name":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							name = propKey;
							break;
						case "checked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							checked = propKey;
							break;
						case "defaultChecked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultChecked = propKey;
							break;
						case "value":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							value = propKey;
							break;
						case "defaultValue":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultValue = propKey;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propKey) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: propKey !== lastProp && setProp(domElement, tag, propKey$221, propKey, nextProps, lastProp);
					}
				}
				updateInput(domElement, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name);
				return;
			case "select":
				propKey = value = defaultValue = propKey$221 = null;
				for (type in lastProps) if (lastDefaultValue = lastProps[type], lastProps.hasOwnProperty(type) && null != lastDefaultValue) switch (type) {
					case "value": break;
					case "multiple": propKey = lastDefaultValue;
					default: nextProps.hasOwnProperty(type) || setProp(domElement, tag, type, null, nextProps, lastDefaultValue);
				}
				for (name in nextProps) if (type = nextProps[name], lastDefaultValue = lastProps[name], nextProps.hasOwnProperty(name) && (null != type || null != lastDefaultValue)) switch (name) {
					case "value":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						propKey$221 = type;
						break;
					case "defaultValue":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						defaultValue = type;
						break;
					case "multiple": type !== lastDefaultValue && (viewTransitionMutationContext = !0), value = type;
					default: type !== lastDefaultValue && setProp(domElement, tag, name, type, nextProps, lastDefaultValue);
				}
				tag = defaultValue;
				lastProps = value;
				nextProps = propKey;
				null != propKey$221 ? updateOptions(domElement, !!lastProps, propKey$221, !1) : !!nextProps !== !!lastProps && (null != tag ? updateOptions(domElement, !!lastProps, tag, !0) : updateOptions(domElement, !!lastProps, lastProps ? [] : "", !1));
				return;
			case "textarea":
				propKey = propKey$221 = null;
				for (defaultValue in lastProps) if (name = lastProps[defaultValue], lastProps.hasOwnProperty(defaultValue) && null != name && !nextProps.hasOwnProperty(defaultValue)) switch (defaultValue) {
					case "value": break;
					case "children": break;
					default: setProp(domElement, tag, defaultValue, null, nextProps, name);
				}
				for (value in nextProps) if (name = nextProps[value], type = lastProps[value], nextProps.hasOwnProperty(value) && (null != name || null != type)) switch (value) {
					case "value":
						name !== type && (viewTransitionMutationContext = !0);
						propKey$221 = name;
						break;
					case "defaultValue":
						name !== type && (viewTransitionMutationContext = !0);
						propKey = name;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (null != name) throw Error(formatProdErrorMessage(91));
						break;
					default: name !== type && setProp(domElement, tag, value, name, nextProps, type);
				}
				updateTextarea(domElement, propKey$221, propKey);
				return;
			case "option":
				for (var propKey$237 in lastProps) if (propKey$221 = lastProps[propKey$237], lastProps.hasOwnProperty(propKey$237) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$237)) switch (propKey$237) {
					case "selected":
						domElement.selected = !1;
						break;
					default: setProp(domElement, tag, propKey$237, null, nextProps, propKey$221);
				}
				for (lastDefaultValue in nextProps) if (propKey$221 = nextProps[lastDefaultValue], propKey = lastProps[lastDefaultValue], nextProps.hasOwnProperty(lastDefaultValue) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (lastDefaultValue) {
					case "selected":
						propKey$221 !== propKey && (viewTransitionMutationContext = !0);
						domElement.selected = propKey$221 && "function" !== typeof propKey$221 && "symbol" !== typeof propKey$221;
						break;
					default: setProp(domElement, tag, lastDefaultValue, propKey$221, nextProps, propKey);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var propKey$242 in lastProps) propKey$221 = lastProps[propKey$242], lastProps.hasOwnProperty(propKey$242) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$242) && setProp(domElement, tag, propKey$242, null, nextProps, propKey$221);
				for (checked in nextProps) if (propKey$221 = nextProps[checked], propKey = lastProps[checked], nextProps.hasOwnProperty(checked) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (checked) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (null != propKey$221) throw Error(formatProdErrorMessage(137, tag));
						break;
					default: setProp(domElement, tag, checked, propKey$221, nextProps, propKey);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (var propKey$247 in lastProps) propKey$221 = lastProps[propKey$247], lastProps.hasOwnProperty(propKey$247) && void 0 !== propKey$221 && !nextProps.hasOwnProperty(propKey$247) && setPropOnCustomElement(domElement, tag, propKey$247, void 0, nextProps, propKey$221);
				for (defaultChecked in nextProps) propKey$221 = nextProps[defaultChecked], propKey = lastProps[defaultChecked], !nextProps.hasOwnProperty(defaultChecked) || propKey$221 === propKey || void 0 === propKey$221 && void 0 === propKey || setPropOnCustomElement(domElement, tag, defaultChecked, propKey$221, nextProps, propKey);
				return;
			}
		}
		for (var propKey$252 in lastProps) propKey$221 = lastProps[propKey$252], lastProps.hasOwnProperty(propKey$252) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$252) && setProp(domElement, tag, propKey$252, null, nextProps, propKey$221);
		for (lastProp in nextProps) propKey$221 = nextProps[lastProp], propKey = lastProps[lastProp], !nextProps.hasOwnProperty(lastProp) || propKey$221 === propKey || null == propKey$221 && null == propKey || setProp(domElement, tag, lastProp, propKey$221, nextProps, propKey);
	}
	function isLikelyStaticResource(initiatorType) {
		switch (initiatorType) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function estimateBandwidth() {
		if ("function" === typeof performance.getEntriesByType) {
			for (var count = 0, bits = 0, resourceEntries = performance.getEntriesByType("resource"), i = 0; i < resourceEntries.length; i++) {
				var entry = resourceEntries[i], transferSize = entry.transferSize, initiatorType = entry.initiatorType, duration = entry.duration;
				if (transferSize && duration && isLikelyStaticResource(initiatorType)) {
					initiatorType = 0;
					duration = entry.responseEnd;
					for (i += 1; i < resourceEntries.length; i++) {
						var overlapEntry = resourceEntries[i], overlapStartTime = overlapEntry.startTime;
						if (overlapStartTime > duration) break;
						var overlapTransferSize = overlapEntry.transferSize, overlapInitiatorType = overlapEntry.initiatorType;
						overlapTransferSize && isLikelyStaticResource(overlapInitiatorType) && (overlapEntry = overlapEntry.responseEnd, initiatorType += overlapTransferSize * (overlapEntry < duration ? 1 : (duration - overlapStartTime) / (overlapEntry - overlapStartTime)));
					}
					--i;
					bits += 8 * (transferSize + initiatorType) / (entry.duration / 1e3);
					count++;
					if (10 < count) break;
				}
			}
			if (0 < count) return bits / count / 1e6;
		}
		return navigator.connection && (count = navigator.connection.downlink, "number" === typeof count) ? count : 5;
	}
	var eventsEnabled = null;
	var selectionInformation = null;
	function getOwnerDocumentFromRootContainer(rootContainerElement) {
		return 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
	}
	function getOwnHostContext(namespaceURI) {
		switch (namespaceURI) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function getChildHostContextProd(parentNamespace, type) {
		if (0 === parentNamespace) switch (type) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return 1 === parentNamespace && "foreignObject" === type ? 0 : parentNamespace;
	}
	function createHoistableInstance(type, props, rootContainerInstance, internalInstanceHandle) {
		rootContainerInstance = getOwnerDocumentFromRootContainer(rootContainerInstance).createElement(type);
		rootContainerInstance[internalInstanceKey] = internalInstanceHandle;
		rootContainerInstance[internalPropsKey] = props;
		setInitialProperties(rootContainerInstance, type, props);
		markNodeAsHoistable(rootContainerInstance);
		return rootContainerInstance;
	}
	function shouldSetTextContent(type, props) {
		return "textarea" === type || "noscript" === type || "string" === typeof props.children || "number" === typeof props.children || "bigint" === typeof props.children || "object" === typeof props.dangerouslySetInnerHTML && null !== props.dangerouslySetInnerHTML && null != props.dangerouslySetInnerHTML.__html;
	}
	var currentPopstateTransitionEvent = null;
	function shouldAttemptEagerTransition() {
		var event = window.event;
		if (event && "popstate" === event.type) {
			if (event === currentPopstateTransitionEvent) return !1;
			currentPopstateTransitionEvent = event;
			return !0;
		}
		currentPopstateTransitionEvent = null;
		return !1;
	}
	var scheduleTimeout = "function" === typeof setTimeout ? setTimeout : void 0;
	var cancelTimeout = "function" === typeof clearTimeout ? clearTimeout : void 0;
	var localPromise = "function" === typeof Promise ? Promise : void 0;
	var localRequestAnimationFrame = "function" === typeof requestAnimationFrame ? requestAnimationFrame : scheduleTimeout;
	var scheduleMicrotask = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof localPromise ? function(callback) {
		return localPromise.resolve(null).then(callback).catch(handleErrorInNextTick);
	} : scheduleTimeout;
	function handleErrorInNextTick(error) {
		setTimeout(function() {
			throw error;
		});
	}
	function isSingletonScope(type) {
		return "head" === type;
	}
	function clearHydrationBoundary(parentInstance, hydrationInstance) {
		var node = hydrationInstance, depth = 0;
		do {
			var nextNode = node.nextSibling;
			parentInstance.removeChild(node);
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node || "/&" === node) {
				if (0 === depth) {
					parentInstance.removeChild(nextNode);
					retryIfBlockedOn(hydrationInstance);
					return;
				}
				depth--;
			} else if ("$" === node || "$?" === node || "$~" === node || "$!" === node || "&" === node) depth++;
			else if ("html" === node) clearSingletonPreambleContribution(parentInstance.ownerDocument.documentElement);
			else if ("head" === node) {
				node = parentInstance.ownerDocument.head;
				clearSingletonPreambleContribution(node);
				for (var node$jscomp$0 = node.firstChild; node$jscomp$0;) {
					var nextNode$jscomp$0 = node$jscomp$0.nextSibling, nodeName = node$jscomp$0.nodeName;
					node$jscomp$0[internalHoistableMarker] || "SCRIPT" === nodeName || "STYLE" === nodeName || "LINK" === nodeName && "stylesheet" === node$jscomp$0.rel.toLowerCase() || node.removeChild(node$jscomp$0);
					node$jscomp$0 = nextNode$jscomp$0;
				}
			} else "body" === node && clearSingletonPreambleContribution(parentInstance.ownerDocument.body);
			node = nextNode;
		} while (node);
		retryIfBlockedOn(hydrationInstance);
	}
	function hideOrUnhideDehydratedBoundary(suspenseInstance, isHidden) {
		var node = suspenseInstance;
		suspenseInstance = 0;
		do {
			var nextNode = node.nextSibling;
			1 === node.nodeType ? isHidden ? (node._stashedDisplay = node.style.display, node.style.display = "none") : (node.style.display = node._stashedDisplay || "", "" === node.getAttribute("style") && node.removeAttribute("style")) : 3 === node.nodeType && (isHidden ? (node._stashedText = node.nodeValue, node.nodeValue = "") : node.nodeValue = node._stashedText || "");
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node) if (0 === suspenseInstance) break;
			else suspenseInstance--;
			else "$" !== node && "$?" !== node && "$~" !== node && "$!" !== node || suspenseInstance++;
			node = nextNode;
		} while (node);
	}
	function applyViewTransitionName(instance, name, className) {
		name = CSS.escape(name) !== name ? "r-" + btoa(name).replace(/=/g, "") : name;
		instance.style.viewTransitionName = name;
		null != className && (instance.style.viewTransitionClass = className);
		className = getComputedStyle(instance);
		if ("inline" === className.display) {
			name = instance.getClientRects();
			if (1 === name.length) var JSCompiler_inline_result = 1;
			else for (var i = JSCompiler_inline_result = 0; i < name.length; i++) {
				var rect = name[i];
				0 < rect.width && 0 < rect.height && JSCompiler_inline_result++;
			}
			1 === JSCompiler_inline_result && (instance = instance.style, instance.display = 1 === name.length ? "inline-block" : "block", instance.marginTop = "-" + className.paddingTop, instance.marginBottom = "-" + className.paddingBottom);
		}
	}
	function restoreViewTransitionName(instance, props) {
		instance = instance.style;
		props = props.style;
		var viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionName") ? props.viewTransitionName : props.hasOwnProperty("view-transition-name") ? props["view-transition-name"] : null : null;
		instance.viewTransitionName = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionClass") ? props.viewTransitionClass : props.hasOwnProperty("view-transition-class") ? props["view-transition-class"] : null : null;
		instance.viewTransitionClass = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		"inline-block" === instance.display && (null == props ? instance.display = instance.margin = "" : (viewTransitionName = props.display, instance.display = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, viewTransitionName = props.margin, null != viewTransitionName ? instance.margin = viewTransitionName : (viewTransitionName = props.hasOwnProperty("marginTop") ? props.marginTop : props["margin-top"], instance.marginTop = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, props = props.hasOwnProperty("marginBottom") ? props.marginBottom : props["margin-bottom"], instance.marginBottom = null == props || "boolean" === typeof props ? "" : props)));
	}
	function createMeasurement(rect, computedStyle, element) {
		element = element.ownerDocument.defaultView;
		return {
			rect,
			abs: "absolute" === computedStyle.position || "fixed" === computedStyle.position,
			clip: "none" !== computedStyle.clipPath || "visible" !== computedStyle.overflow || "none" !== computedStyle.filter || "none" !== computedStyle.mask || "none" !== computedStyle.mask || "0px" !== computedStyle.borderRadius,
			view: 0 <= rect.bottom && 0 <= rect.right && rect.top <= element.innerHeight && rect.left <= element.innerWidth
		};
	}
	function measureInstance(instance) {
		return createMeasurement(instance.getBoundingClientRect(), getComputedStyle(instance), instance);
	}
	function measureClonedInstance(instance) {
		var measuredRect = instance.getBoundingClientRect();
		measuredRect = new DOMRect(measuredRect.x + 2e4, measuredRect.y + 2e4, measuredRect.width, measuredRect.height);
		var computedStyle = getComputedStyle(instance);
		return createMeasurement(measuredRect, computedStyle, instance);
	}
	function forceLayout(ownerDocument) {
		return ownerDocument.documentElement.clientHeight;
	}
	function waitForImageToLoad(resolve) {
		this.addEventListener("load", resolve);
		this.addEventListener("error", resolve);
	}
	function startViewTransition(suspendedState, rootContainer, transitionTypes, mutationCallback, layoutCallback, afterMutationCallback, spawnedWorkCallback, passiveCallback, errorCallback) {
		var ownerDocument = 9 === rootContainer.nodeType ? rootContainer : rootContainer.ownerDocument;
		try {
			var transition = ownerDocument.startViewTransition({
				update: function() {
					var ownerWindow = ownerDocument.defaultView, pendingNavigation = ownerWindow.navigation && ownerWindow.navigation.transition, previousFontLoadingStatus = ownerDocument.fonts.status;
					mutationCallback();
					var blockingPromises = [];
					"loaded" === previousFontLoadingStatus && (forceLayout(ownerDocument), "loading" === ownerDocument.fonts.status && blockingPromises.push(ownerDocument.fonts.ready));
					previousFontLoadingStatus = blockingPromises.length;
					if (null !== suspendedState) for (var suspenseyImages = suspendedState.suspenseyImages, imgBytes = 0, i = 0; i < suspenseyImages.length; i++) {
						var suspenseyImage = suspenseyImages[i];
						if (!suspenseyImage.complete) {
							var rect = suspenseyImage.getBoundingClientRect();
							if (0 < rect.bottom && 0 < rect.right && rect.top < ownerWindow.innerHeight && rect.left < ownerWindow.innerWidth) {
								imgBytes += estimateImageBytes(suspenseyImage);
								if (imgBytes > estimatedBytesWithinLimit) {
									blockingPromises.length = previousFontLoadingStatus;
									break;
								}
								suspenseyImage = new Promise(waitForImageToLoad.bind(suspenseyImage));
								blockingPromises.push(suspenseyImage);
							}
						}
					}
					if (0 < blockingPromises.length) return ownerWindow = Promise.race([Promise.all(blockingPromises), new Promise(function(resolve) {
						return setTimeout(resolve, 500);
					})]).then(layoutCallback, layoutCallback), (pendingNavigation ? Promise.allSettled([pendingNavigation.finished, ownerWindow]) : ownerWindow).then(afterMutationCallback, afterMutationCallback);
					layoutCallback();
					if (pendingNavigation) return pendingNavigation.finished.then(afterMutationCallback, afterMutationCallback);
					afterMutationCallback();
				},
				types: transitionTypes
			});
			ownerDocument.__reactViewTransition = transition;
			var viewTransitionAnimations = [];
			transition.ready.then(function() {
				for (var animations = ownerDocument.documentElement.getAnimations({ subtree: !0 }), i = 0; i < animations.length; i++) {
					var animation = animations[i], effect = animation.effect, pseudoElement = effect.pseudoElement;
					if (null != pseudoElement && pseudoElement.startsWith("::view-transition")) {
						viewTransitionAnimations.push(animation);
						animation = effect.getKeyframes();
						for (var height = pseudoElement = void 0, unchangedDimensions = !0, j = 0; j < animation.length; j++) {
							var keyframe = animation[j], w = keyframe.width;
							if (void 0 === pseudoElement) pseudoElement = w;
							else if (pseudoElement !== w) {
								unchangedDimensions = !1;
								break;
							}
							w = keyframe.height;
							if (void 0 === height) height = w;
							else if (height !== w) {
								unchangedDimensions = !1;
								break;
							}
							delete keyframe.width;
							delete keyframe.height;
							"none" === keyframe.transform && delete keyframe.transform;
						}
						unchangedDimensions && void 0 !== pseudoElement && void 0 !== height && (effect.setKeyframes(animation), unchangedDimensions = getComputedStyle(effect.target, effect.pseudoElement), unchangedDimensions.width !== pseudoElement || unchangedDimensions.height !== height) && (unchangedDimensions = animation[0], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, unchangedDimensions = animation[animation.length - 1], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, effect.setKeyframes(animation));
					}
				}
				spawnedWorkCallback();
			}, function(error) {
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				try {
					if ("object" === typeof error && null !== error) switch (error.name) {
						case "InvalidStateError": if ("View transition was skipped because document visibility state is hidden." === error.message || "Skipping view transition because document visibility state has become hidden." === error.message || "Skipping view transition because viewport size changed." === error.message || "Transition was aborted because of invalid state" === error.message) error = null;
					}
					null !== error && errorCallback(error);
				} finally {
					mutationCallback(), layoutCallback(), spawnedWorkCallback();
				}
			});
			transition.finished.finally(function() {
				for (var i = 0; i < viewTransitionAnimations.length; i++) viewTransitionAnimations[i].cancel();
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				passiveCallback();
			});
			return transition;
		} catch (x) {
			return mutationCallback(), layoutCallback(), spawnedWorkCallback(), null;
		}
	}
	function ViewTransitionPseudoElement(pseudo, name) {
		this._scope = document.documentElement;
		this._selector = "::view-transition-" + pseudo + "(" + name + ")";
	}
	ViewTransitionPseudoElement.prototype.animate = function(keyframes, options) {
		options = "number" === typeof options ? { duration: options } : assign({}, options);
		options.pseudoElement = this._selector;
		return this._scope.animate(keyframes, options);
	};
	ViewTransitionPseudoElement.prototype.getAnimations = function() {
		for (var scope = this._scope, selector = this._selector, animations = scope.getAnimations({ subtree: !0 }), result = [], i = 0; i < animations.length; i++) {
			var effect = animations[i].effect;
			null !== effect && effect.target === scope && effect.pseudoElement === selector && result.push(animations[i]);
		}
		return result;
	};
	ViewTransitionPseudoElement.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function createViewTransitionInstance(name) {
		return {
			name,
			group: new ViewTransitionPseudoElement("group", name),
			imagePair: new ViewTransitionPseudoElement("image-pair", name),
			old: new ViewTransitionPseudoElement("old", name),
			new: new ViewTransitionPseudoElement("new", name)
		};
	}
	function FragmentInstance(fragmentFiber) {
		this._fragmentFiber = fragmentFiber;
		this._observers = this._eventListeners = null;
	}
	FragmentInstance.prototype.addEventListener = function(type, listener, optionsOrUseCapture) {
		var signal = null, cleanup = null;
		if (null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && (signal = optionsOrUseCapture.signal || null, null !== signal && signal.aborted)) return;
		null === this._eventListeners && (this._eventListeners = []);
		var listeners = this._eventListeners;
		if (-1 === indexOfEventListener(listeners, type, listener, optionsOrUseCapture)) {
			var fragmentInstance = this, attachedListener = listener;
			null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && !0 === optionsOrUseCapture.once && (attachedListener = function(event) {
				fragmentInstance.removeEventListener(type, listener, optionsOrUseCapture);
				"function" === typeof listener ? listener.call(this, event) : listener.handleEvent(event);
			});
			null !== signal && (cleanup = fragmentInstance.removeEventListener.bind(fragmentInstance, type, listener, optionsOrUseCapture), signal.addEventListener("abort", cleanup, { once: !0 }), cleanup = signal.removeEventListener.bind(signal, "abort", cleanup));
			signal = getAttachOptions(optionsOrUseCapture);
			listeners.push({
				type,
				listener,
				optionsOrUseCapture,
				attachedListener,
				cleanup
			});
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, addEventListenerToChild, type, attachedListener, signal);
		}
		this._eventListeners = listeners;
	};
	function addEventListenerToChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).addEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	FragmentInstance.prototype.removeEventListener = function(type, listener, optionsOrUseCapture) {
		var listeners = this._eventListeners;
		if (null !== listeners && (listener = indexOfEventListener(listeners, type, listener, optionsOrUseCapture), -1 !== listener)) {
			var _listeners$index = listeners[listener];
			optionsOrUseCapture = _listeners$index.attachedListener;
			var cleanup = _listeners$index.cleanup;
			_listeners$index = getAttachOptions(_listeners$index.optionsOrUseCapture);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, removeEventListenerFromChild, type, optionsOrUseCapture, _listeners$index);
			listeners.splice(listener, 1);
			null !== cleanup && cleanup();
		}
	};
	function removeEventListenerFromChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).removeEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	function getAttachOptions(opts) {
		return null != opts && "boolean" !== typeof opts && (!0 === opts.once || opts.signal instanceof AbortSignal) ? {
			capture: opts.capture,
			passive: opts.passive
		} : opts;
	}
	function normalizeListenerOptions(opts) {
		return null == opts ? "c=0" : "boolean" === typeof opts ? "c=" + (opts ? "1" : "0") : "c=" + (opts.capture ? "1" : "0");
	}
	function indexOfEventListener(eventListeners, type, listener, optionsOrUseCapture) {
		if (0 === eventListeners.length) return -1;
		optionsOrUseCapture = normalizeListenerOptions(optionsOrUseCapture);
		for (var i = 0; i < eventListeners.length; i++) {
			var item = eventListeners[i];
			if (item.type === type && item.listener === listener && normalizeListenerOptions(item.optionsOrUseCapture) === optionsOrUseCapture) return i;
		}
		return -1;
	}
	FragmentInstance.prototype.dispatchEvent = function(event) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return !0;
		parentHostFiber = getInstanceFromHostFiber(parentHostFiber);
		var eventListeners = this._eventListeners;
		if (null !== eventListeners && 0 < eventListeners.length || !event.bubbles) {
			var temp = 9 === parentHostFiber.nodeType ? parentHostFiber.createComment("") : document.createTextNode("");
			if (eventListeners) for (var i = 0; i < eventListeners.length; i++) {
				var _eventListeners$i = eventListeners[i];
				temp.addEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			}
			parentHostFiber.appendChild(temp);
			event = temp.dispatchEvent(event);
			if (eventListeners) for (i = 0; i < eventListeners.length; i++) _eventListeners$i = eventListeners[i], temp.removeEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			parentHostFiber.removeChild(temp);
			return event;
		}
		return parentHostFiber.dispatchEvent(event);
	};
	FragmentInstance.prototype.focus = function(focusOptions) {
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, setFocusOnFiberIfFocusable, focusOptions, void 0, void 0);
	};
	function setFocusOnFiberIfFocusable(fiber, focusOptions) {
		if (6 === fiber.tag) return !1;
		fiber = getInstanceFromHostFiber(fiber);
		return setFocusIfFocusable(fiber, focusOptions);
	}
	FragmentInstance.prototype.focusLast = function(focusOptions) {
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, collectChildren, children, void 0, void 0);
		for (var i = children.length - 1; 0 <= i && !setFocusOnFiberIfFocusable(children[i], focusOptions); i--);
	};
	function collectChildren(child, collection) {
		collection.push(child);
		return !1;
	}
	FragmentInstance.prototype.blur = function() {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		null !== parentHostFiber && (parentHostFiber = getInstanceFromHostFiber(parentHostFiber), parentHostFiber = getOwnerDocumentFromRootContainer(parentHostFiber).activeElement, null !== parentHostFiber && traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, blurActiveElementWithinFragment, parentHostFiber, void 0, void 0));
	};
	function blurActiveElementWithinFragment(child, activeElement) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		return child === activeElement || child.contains(activeElement) ? (activeElement.blur(), !0) : !1;
	}
	FragmentInstance.prototype.observeUsing = function(observer) {
		null === this._observers && (this._observers = /* @__PURE__ */ new Set());
		this._observers.add(observer);
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, observeChild, observer, void 0, void 0);
	};
	function observeChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.observe(child);
		return !1;
	}
	FragmentInstance.prototype.unobserveUsing = function(observer) {
		var observers = this._observers;
		if (null !== observers && observers.has(observer)) {
			observers.delete(observer);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, unobserveChild, observer, void 0, void 0);
			for (var i = observers = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				pending.fragmentInstance === this && pending.observer === observer ? observer.unobserve(pending.instance) : pendingIntersectionUnobserves[observers++] = pending;
			}
			pendingIntersectionUnobserves.length = observers;
		}
	};
	function unobserveChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.unobserve(child);
		return !1;
	}
	var pendingIntersectionUnobserves = [];
	var intersectionUnobserveScheduled = !1;
	function schedulePendingIntersectionUnobserve(fragmentInstance, observer, instance) {
		pendingIntersectionUnobserves.push({
			fragmentInstance,
			observer,
			instance
		});
		intersectionUnobserveScheduled || (intersectionUnobserveScheduled = !0, requestPostPaintCallback(function() {
			intersectionUnobserveScheduled = !1;
			var pending = pendingIntersectionUnobserves;
			pendingIntersectionUnobserves = [];
			for (var i = 0; i < pending.length; i++) {
				var item = pending[i];
				item.observer.unobserve(item.instance);
			}
		}));
	}
	FragmentInstance.prototype.getClientRects = function() {
		var rects = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectClientRects, rects, void 0, void 0);
		return rects;
	};
	function collectClientRects(child, rects) {
		if (6 === child.tag) {
			child = child.stateNode;
			var range = child.ownerDocument.createRange();
			range.selectNodeContents(child);
			rects.push.apply(rects, range.getClientRects());
		} else child = getInstanceFromHostFiber(child), rects.push.apply(rects, child.getClientRects());
		return !1;
	}
	FragmentInstance.prototype.getRootNode = function(getRootNodeOptions) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		return null === parentHostFiber ? this : getInstanceFromHostFiber(parentHostFiber).getRootNode(getRootNodeOptions);
	};
	FragmentInstance.prototype.compareDocumentPosition = function(otherNode) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var parentHostInstance = getInstanceFromHostFiber(parentHostFiber);
		if (0 === children.length) {
			children = parentHostInstance;
			if (fiberIsPortaledIntoHost(this._fragmentFiber)) {
				a: {
					for (parentHostFiber = this._fragmentFiber.return; null !== parentHostFiber;) {
						if (4 === parentHostFiber.tag) {
							parentHostFiber = parentHostFiber.stateNode.containerInfo;
							break a;
						}
						if (3 === parentHostFiber.tag || 5 === parentHostFiber.tag || 27 === parentHostFiber.tag) break;
						parentHostFiber = parentHostFiber.return;
					}
					parentHostFiber = null;
				}
				null != parentHostFiber && (children = parentHostFiber);
			}
			parentHostFiber = this._fragmentFiber;
			var result = parentHostInstance = children.compareDocumentPosition(otherNode);
			children === otherNode ? result = Node.DOCUMENT_POSITION_CONTAINS : parentHostInstance & Node.DOCUMENT_POSITION_CONTAINED_BY && (children = getFragmentInstanceOrTextInstanceSiblings(parentHostFiber)[1], null === children ? result = Node.DOCUMENT_POSITION_PRECEDING : (otherNode = getInstanceFromHostFiber(children).compareDocumentPosition(otherNode), result = 0 === otherNode || otherNode & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING));
			return result |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		parentHostFiber = getInstanceFromHostFiber(children[0]);
		result = getInstanceFromHostFiber(children[children.length - 1]);
		var parentHostInstanceFromDOM = fiberIsPortaledIntoHost(this._fragmentFiber) ? parentHostFiber.parentElement : parentHostInstance;
		if (null == parentHostInstanceFromDOM) return Node.DOCUMENT_POSITION_DISCONNECTED;
		parentHostInstance = parentHostInstanceFromDOM.compareDocumentPosition(parentHostFiber) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		parentHostInstanceFromDOM = parentHostInstanceFromDOM.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var firstResult = parentHostFiber.compareDocumentPosition(otherNode), lastResult = result.compareDocumentPosition(otherNode), otherNodeIsWithinFirstOrLastChild = firstResult & Node.DOCUMENT_POSITION_CONTAINED_BY || lastResult & Node.DOCUMENT_POSITION_CONTAINED_BY;
		lastResult = parentHostInstance && parentHostInstanceFromDOM && firstResult & Node.DOCUMENT_POSITION_FOLLOWING && lastResult & Node.DOCUMENT_POSITION_PRECEDING;
		parentHostFiber = parentHostInstance && parentHostFiber === otherNode || parentHostInstanceFromDOM && result === otherNode || otherNodeIsWithinFirstOrLastChild || lastResult ? Node.DOCUMENT_POSITION_CONTAINED_BY : !parentHostInstance && parentHostFiber === otherNode || !parentHostInstanceFromDOM && result === otherNode ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : firstResult;
		return parentHostFiber & Node.DOCUMENT_POSITION_DISCONNECTED || parentHostFiber & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || validateDocumentPositionWithFiberTree(parentHostFiber, this._fragmentFiber, children[0], children[children.length - 1], otherNode) ? parentHostFiber : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function validateDocumentPositionWithFiberTree(documentPosition, fragmentFiber, precedingBoundaryFiber, followingBoundaryFiber, otherNode) {
		var otherFiber = getClosestInstanceFromNode(otherNode);
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (precedingBoundaryFiber = !!otherFiber) a: {
				for (; null !== otherFiber;) {
					if (7 === otherFiber.tag && (otherFiber === fragmentFiber || otherFiber.alternate === fragmentFiber)) {
						precedingBoundaryFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				precedingBoundaryFiber = !1;
			}
			return precedingBoundaryFiber;
		}
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINS) {
			if (null === otherFiber) return otherFiber = otherNode.ownerDocument, otherNode === otherFiber || otherNode === otherFiber.documentElement || otherNode === otherFiber.body;
			a: {
				otherFiber = fragmentFiber;
				for (fragmentFiber = getFragmentParentInstanceOrContainerFiber(fragmentFiber); null !== otherFiber;) {
					if (!(5 !== otherFiber.tag && 3 !== otherFiber.tag && 27 !== otherFiber.tag || otherFiber !== fragmentFiber && otherFiber.alternate !== fragmentFiber)) {
						otherFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				otherFiber = !1;
			}
			return otherFiber;
		}
		return documentPosition & Node.DOCUMENT_POSITION_PRECEDING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === precedingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(precedingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberPrecedingCheck, otherFiber, precedingBoundaryFiber), otherFiber = searchTarget, searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : documentPosition & Node.DOCUMENT_POSITION_FOLLOWING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === followingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(followingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberFollowingCheck, otherFiber, followingBoundaryFiber), otherFiber = searchTarget, searchBoundary = searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : !1;
	}
	function scrollTextNodeIntoView(textNode, resolvedAlignToTop) {
		var range = textNode.ownerDocument.createRange();
		range.selectNodeContents(textNode);
		textNode = range.getBoundingClientRect();
		window.scrollTo(window.scrollX + textNode.left, resolvedAlignToTop ? window.scrollY + textNode.top : window.scrollY + textNode.bottom - window.innerHeight);
	}
	FragmentInstance.prototype.scrollIntoView = function(alignToTop) {
		if ("object" === typeof alignToTop) throw Error(formatProdErrorMessage(566));
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var resolvedAlignToTop = !1 !== alignToTop;
		if (0 === children.length) {
			var hostSiblings = getFragmentInstanceOrTextInstanceSiblings(this._fragmentFiber);
			hostSiblings = resolvedAlignToTop ? hostSiblings[1] || hostSiblings[0] || getFragmentParentInstanceOrContainerFiber(this._fragmentFiber) : hostSiblings[0] || hostSiblings[1];
			if (null === hostSiblings) return;
			if (6 === hostSiblings.tag) {
				alignToTop = getInstanceFromHostFiber(hostSiblings);
				scrollTextNodeIntoView(alignToTop, resolvedAlignToTop);
				return;
			}
			hostSiblings = getInstanceFromHostFiber(hostSiblings);
			if (9 !== hostSiblings.nodeType) {
				if (11 === hostSiblings.nodeType) {
					resolvedAlignToTop = "host" in hostSiblings ? hostSiblings.host : null;
					null !== resolvedAlignToTop && resolvedAlignToTop.scrollIntoView(alignToTop);
					return;
				}
				hostSiblings.scrollIntoView(alignToTop);
			}
		}
		for (hostSiblings = resolvedAlignToTop ? children.length - 1 : 0; hostSiblings !== (resolvedAlignToTop ? -1 : children.length);) {
			var child = children[hostSiblings];
			6 === child.tag ? (child = getInstanceFromHostFiber(child), scrollTextNodeIntoView(child, resolvedAlignToTop)) : getInstanceFromHostFiber(child).scrollIntoView(alignToTop);
			hostSiblings += resolvedAlignToTop ? -1 : 1;
		}
	};
	function addFragmentHandleToFiber(child, fragmentInstance) {
		child = getInstanceFromHostFiber(child);
		addFragmentHandleToInstance(child, fragmentInstance);
		return !1;
	}
	function addFragmentHandleToInstance(instance, fragmentInstance) {
		instance.reactFragments ??= /* @__PURE__ */ new Set();
		instance.reactFragments.add(fragmentInstance);
	}
	function commitNewChildToFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i$jscomp$0 = 0; i$jscomp$0 < eventListeners.length; i$jscomp$0++) {
			var _eventListeners$i3 = eventListeners[i$jscomp$0];
			childInstance.addEventListener(_eventListeners$i3.type, _eventListeners$i3.attachedListener, getAttachOptions(_eventListeners$i3.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			for (var writeIdx = 0, i = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				if (pending.fragmentInstance !== fragmentInstance || pending.observer !== observer || pending.instance !== childInstance) pendingIntersectionUnobserves[writeIdx++] = pending;
			}
			pendingIntersectionUnobserves.length = writeIdx;
			observer.observe(childInstance);
		}), addFragmentHandleToInstance(childInstance, fragmentInstance));
	}
	function deleteChildFromFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i = 0; i < eventListeners.length; i++) {
			var _eventListeners$i4 = eventListeners[i];
			childInstance.removeEventListener(_eventListeners$i4.type, _eventListeners$i4.attachedListener, getAttachOptions(_eventListeners$i4.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			"string" === typeof observer.rootMargin ? schedulePendingIntersectionUnobserve(fragmentInstance, observer, childInstance) : observer.unobserve(childInstance);
		}), null != childInstance.reactFragments && childInstance.reactFragments.delete(fragmentInstance));
	}
	function clearContainerSparingly(container) {
		var nextNode = container.firstChild;
		nextNode && 10 === nextNode.nodeType && (nextNode = nextNode.nextSibling);
		for (; nextNode;) {
			var node = nextNode;
			nextNode = nextNode.nextSibling;
			switch (node.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					clearContainerSparingly(node);
					detachDeletedInstance(node);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if ("stylesheet" === node.rel.toLowerCase()) continue;
			}
			container.removeChild(node);
		}
	}
	function canHydrateInstance(instance, type, props, inRootOrSingleton) {
		for (; 1 === instance.nodeType;) {
			var anyProps = props;
			if (instance.nodeName.toLowerCase() !== type.toLowerCase()) {
				if (!inRootOrSingleton && ("INPUT" !== instance.nodeName || "hidden" !== instance.type)) break;
			} else if (!inRootOrSingleton) if ("input" === type && "hidden" === instance.type) {
				var name = null == anyProps.name ? null : "" + anyProps.name;
				if ("hidden" === anyProps.type && instance.getAttribute("name") === name) return instance;
			} else return instance;
			else if (!instance[internalHoistableMarker]) switch (type) {
				case "meta":
					if (!instance.hasAttribute("itemprop")) break;
					return instance;
				case "link":
					name = instance.getAttribute("rel");
					if ("stylesheet" === name && instance.hasAttribute("data-precedence")) break;
					else if (name !== anyProps.rel || instance.getAttribute("href") !== (null == anyProps.href || "" === anyProps.href ? null : anyProps.href) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin) || instance.getAttribute("title") !== (null == anyProps.title ? null : anyProps.title)) break;
					return instance;
				case "style":
					if (instance.hasAttribute("data-precedence")) break;
					return instance;
				case "script":
					name = instance.getAttribute("src");
					if ((name !== (null == anyProps.src ? null : anyProps.src) || instance.getAttribute("type") !== (null == anyProps.type ? null : anyProps.type) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin)) && name && instance.hasAttribute("async") && !instance.hasAttribute("itemprop")) break;
					return instance;
				default: return instance;
			}
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) break;
		}
		return null;
	}
	function canHydrateTextInstance(instance, text, inRootOrSingleton) {
		if ("" === text) return null;
		for (; 3 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function canHydrateHydrationBoundary(instance, inRootOrSingleton) {
		for (; 8 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function isSuspenseInstancePending(instance) {
		return "$?" === instance.data || "$~" === instance.data;
	}
	function isSuspenseInstanceFallback(instance) {
		return "$!" === instance.data || "$?" === instance.data && "loading" !== instance.ownerDocument.readyState;
	}
	function registerSuspenseInstanceRetry(instance, callback) {
		var ownerDocument = instance.ownerDocument;
		if ("$~" === instance.data) instance._reactRetry = callback;
		else if ("$?" !== instance.data || "loading" !== ownerDocument.readyState) callback();
		else {
			var listener = function() {
				callback();
				ownerDocument.removeEventListener("DOMContentLoaded", listener);
			};
			ownerDocument.addEventListener("DOMContentLoaded", listener);
			instance._reactRetry = listener;
		}
	}
	function getNextHydratable(node) {
		for (; null != node; node = node.nextSibling) {
			var nodeType = node.nodeType;
			if (1 === nodeType || 3 === nodeType) break;
			if (8 === nodeType) {
				nodeType = node.data;
				if ("$" === nodeType || "$!" === nodeType || "$?" === nodeType || "$~" === nodeType || "&" === nodeType || "F!" === nodeType || "F" === nodeType) break;
				if ("/$" === nodeType || "/&" === nodeType) return null;
			}
		}
		return node;
	}
	var previousHydratableOnEnteringScopedSingleton = null;
	function getNextHydratableInstanceAfterHydrationBoundary(hydrationInstance) {
		hydrationInstance = hydrationInstance.nextSibling;
		for (var depth = 0; hydrationInstance;) {
			if (8 === hydrationInstance.nodeType) {
				var data = hydrationInstance.data;
				if ("/$" === data || "/&" === data) {
					if (0 === depth) return getNextHydratable(hydrationInstance.nextSibling);
					depth--;
				} else "$" !== data && "$!" !== data && "$?" !== data && "$~" !== data && "&" !== data || depth++;
			}
			hydrationInstance = hydrationInstance.nextSibling;
		}
		return null;
	}
	function getParentHydrationBoundary(targetInstance) {
		targetInstance = targetInstance.previousSibling;
		for (var depth = 0; targetInstance;) {
			if (8 === targetInstance.nodeType) {
				var data = targetInstance.data;
				if ("$" === data || "$!" === data || "$?" === data || "$~" === data || "&" === data) {
					if (0 === depth) return targetInstance;
					depth--;
				} else "/$" !== data && "/&" !== data || depth++;
			}
			targetInstance = targetInstance.previousSibling;
		}
		return null;
	}
	function setFocusIfFocusable(node, focusOptions) {
		function handleFocus() {
			didFocus = !0;
		}
		if (node.ownerDocument.activeElement === node) return !0;
		var didFocus = !1;
		try {
			node.ownerDocument.addEventListener("focus", handleFocus, !0), (node.focus || HTMLElement.prototype.focus).call(node, focusOptions);
		} finally {
			node.ownerDocument.removeEventListener("focus", handleFocus, !0);
		}
		return didFocus;
	}
	function requestPostPaintCallback(callback) {
		localRequestAnimationFrame(function() {
			localRequestAnimationFrame(function(time) {
				return callback(time);
			});
		});
	}
	function resolveSingletonInstance(type, props, rootContainerInstance) {
		props = getOwnerDocumentFromRootContainer(rootContainerInstance);
		switch (type) {
			case "html":
				type = props.documentElement;
				if (!type) throw Error(formatProdErrorMessage(452));
				return type;
			case "head":
				type = props.head;
				if (!type) throw Error(formatProdErrorMessage(453));
				return type;
			case "body":
				type = props.body;
				if (!type) throw Error(formatProdErrorMessage(454));
				return type;
			default: throw Error(formatProdErrorMessage(451));
		}
	}
	function releaseSingletonInstance(instance, type, props) {
		for (var propKey in props) {
			var propValue = props[propKey];
			props.hasOwnProperty(propKey) && null != propValue && setProp(instance, type, propKey, null, emptyProps, propValue);
		}
		null != props.dangerouslySetInnerHTML && (instance.textContent = "");
		instance.onclick === noop$1 && (instance.onclick = null);
		detachDeletedInstance(instance);
	}
	function clearSingletonPreambleContribution(instance) {
		for (var attributes = instance.attributes; attributes.length;) instance.removeAttributeNode(attributes[0]);
		detachDeletedInstance(instance);
	}
	var preloadPropsMap = /* @__PURE__ */ new Map();
	var preconnectsSet = /* @__PURE__ */ new Set();
	function getHoistableRoot(container) {
		if ("function" === typeof container.getRootNode) {
			var rootNode = container.getRootNode();
			if (9 === rootNode.nodeType || 11 === rootNode.nodeType) return rootNode;
		}
		return 9 === container.nodeType ? container : container.ownerDocument;
	}
	var previousDispatcher = ReactDOMSharedInternals.d;
	ReactDOMSharedInternals.d = {
		f: flushSyncWork,
		r: requestFormReset,
		D: prefetchDNS,
		C: preconnect,
		L: preload,
		m: preloadModule,
		X: preinitScript,
		S: preinitStyle,
		M: preinitModuleScript
	};
	function flushSyncWork() {
		var previousWasRendering = previousDispatcher.f(), wasRendering = flushSyncWork$1();
		return previousWasRendering || wasRendering;
	}
	function requestFormReset(form) {
		var formInst = getInstanceFromNode(form);
		null !== formInst && 5 === formInst.tag && "form" === formInst.type ? requestFormReset$1(formInst) : previousDispatcher.r(form);
	}
	var globalDocument = "undefined" === typeof document ? null : document;
	function preconnectAs(rel, href, crossOrigin) {
		var ownerDocument = globalDocument;
		if (ownerDocument && "string" === typeof href && href) {
			var limitedEscapedHref = escapeSelectorAttributeValueInsideDoubleQuotes(href);
			limitedEscapedHref = "link[rel=\"" + rel + "\"][href=\"" + limitedEscapedHref + "\"]";
			"string" === typeof crossOrigin && (limitedEscapedHref += "[crossorigin=\"" + crossOrigin + "\"]");
			preconnectsSet.has(limitedEscapedHref) || (preconnectsSet.add(limitedEscapedHref), rel = {
				rel,
				crossOrigin,
				href
			}, null === ownerDocument.querySelector(limitedEscapedHref) && (href = ownerDocument.createElement("link"), setInitialProperties(href, "link", rel), markNodeAsHoistable(href), ownerDocument.head.appendChild(href)));
		}
	}
	function prefetchDNS(href) {
		previousDispatcher.D(href);
		preconnectAs("dns-prefetch", href, null);
	}
	function preconnect(href, crossOrigin) {
		previousDispatcher.C(href, crossOrigin);
		preconnectAs("preconnect", href, crossOrigin);
	}
	function preload(href, as, options) {
		previousDispatcher.L(href, as, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href && as) {
			var preloadSelector = "link[rel=\"preload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"]";
			"image" === as ? options && options.imageSrcSet ? (preloadSelector += "[imagesrcset=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSrcSet) + "\"]", "string" === typeof options.imageSizes && (preloadSelector += "[imagesizes=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSizes) + "\"]")) : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]" : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]";
			var key = preloadSelector;
			switch (as) {
				case "style":
					key = getStyleKey(href);
					break;
				case "script": key = getScriptKey(href);
			}
			if (!(preloadPropsMap.has(key) || (href = assign({
				rel: "preload",
				href: "image" === as && options && options.imageSrcSet ? void 0 : href,
				as
			}, options), preloadPropsMap.set(key, href), null !== ownerDocument.querySelector(preloadSelector) || "style" === as && ownerDocument.querySelector(getStylesheetSelectorFromKey(key)) || "script" === as && ownerDocument.querySelector(getScriptSelectorFromKey(key))))) {
				var instance = ownerDocument.createElement("link");
				setInitialProperties(instance, "link", href);
				"style" === as && (instance[internalLoadPendingKey] = !0, instance.onload = instance.onerror = function() {
					clearPendingLoadOnNode(instance);
				});
				markNodeAsHoistable(instance);
				ownerDocument.head.appendChild(instance);
			}
		}
	}
	function preloadModule(href, options) {
		previousDispatcher.m(href, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var as = options && "string" === typeof options.as ? options.as : "script", preloadSelector = "link[rel=\"modulepreload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"][href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]", key = preloadSelector;
			switch (as) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": key = getScriptKey(href);
			}
			if (!preloadPropsMap.has(key) && (href = assign({
				rel: "modulepreload",
				href
			}, options), preloadPropsMap.set(key, href), null === ownerDocument.querySelector(preloadSelector))) {
				switch (as) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (ownerDocument.querySelector(getScriptSelectorFromKey(key))) return;
				}
				as = ownerDocument.createElement("link");
				setInitialProperties(as, "link", href);
				markNodeAsHoistable(as);
				ownerDocument.head.appendChild(as);
			}
		}
	}
	function preinitStyle(href, precedence, options) {
		previousDispatcher.S(href, precedence, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var styles = getResourcesFromRoot(ownerDocument).hoistableStyles, key = getStyleKey(href);
			precedence = precedence || "default";
			var resource = styles.get(key);
			if (!resource) {
				var state = {
					loading: 0,
					preload: null
				};
				if (resource = ownerDocument.querySelector(getStylesheetSelectorFromKey(key))) state.loading = 5;
				else {
					href = assign({
						rel: "stylesheet",
						href,
						"data-precedence": precedence
					}, options);
					(options = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(href, options);
					var link = resource = ownerDocument.createElement("link");
					markNodeAsHoistable(link);
					setInitialProperties(link, "link", href);
					link._p = new Promise(function(resolve, reject) {
						link.onload = resolve;
						link.onerror = reject;
					});
					link.addEventListener("load", function() {
						state.loading |= 1;
					});
					link.addEventListener("error", function() {
						state.loading |= 2;
					});
					state.loading |= 4;
					insertStylesheet(resource, precedence, ownerDocument);
				}
				resource = {
					type: "stylesheet",
					instance: resource,
					count: 1,
					state
				};
				styles.set(key, resource);
			}
		}
	}
	function preinitScript(src, options) {
		previousDispatcher.X(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function preinitModuleScript(src, options) {
		previousDispatcher.M(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0,
				type: "module"
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function getResource(type, currentProps, pendingProps, currentResource) {
		var JSCompiler_inline_result = (JSCompiler_inline_result = rootInstanceStackCursor.current) ? getHoistableRoot(JSCompiler_inline_result) : null;
		if (!JSCompiler_inline_result) throw Error(formatProdErrorMessage(446));
		switch (type) {
			case "meta":
			case "title": return null;
			case "style": return "string" === typeof pendingProps.precedence && "string" === typeof pendingProps.href ? (pendingProps = getStyleKey(pendingProps.href), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if ("stylesheet" === pendingProps.rel && "string" === typeof pendingProps.href && "string" === typeof pendingProps.precedence) {
					type = getStyleKey(pendingProps.href);
					var styles$268 = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, resource$269 = styles$268.get(type);
					resource$269 || (JSCompiler_inline_result = JSCompiler_inline_result.ownerDocument || JSCompiler_inline_result, resource$269 = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, styles$268.set(type, resource$269), (styles$268 = JSCompiler_inline_result.querySelector(getStylesheetSelectorFromKey(type))) ? styles$268._p || (resource$269.instance = styles$268, resource$269.state.loading = 5) : (styles$268 = preloadPropsMap.get(type), styles$268 || (styles$268 = {
						rel: "preload",
						as: "style",
						href: pendingProps.href,
						crossOrigin: pendingProps.crossOrigin,
						integrity: pendingProps.integrity,
						media: pendingProps.media,
						hrefLang: pendingProps.hrefLang,
						referrerPolicy: pendingProps.referrerPolicy
					}, preloadPropsMap.set(type, styles$268)), preloadStylesheet(JSCompiler_inline_result, type, styles$268, resource$269.state)));
					if (currentProps && null === currentResource) throw Error(formatProdErrorMessage(528, ""));
					return resource$269;
				}
				if (currentProps && null !== currentResource) throw Error(formatProdErrorMessage(529, ""));
				return null;
			case "script": return currentProps = pendingProps.async, pendingProps = pendingProps.src, "string" === typeof pendingProps && currentProps && "function" !== typeof currentProps && "symbol" !== typeof currentProps ? (pendingProps = getScriptKey(pendingProps), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableScripts, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(formatProdErrorMessage(444, type));
		}
	}
	function getStyleKey(href) {
		return "href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"";
	}
	function getStylesheetSelectorFromKey(key) {
		return "link[rel=\"stylesheet\"][" + key + "]";
	}
	function stylesheetPropsFromRawProps(rawProps) {
		return assign({}, rawProps, {
			"data-precedence": rawProps.precedence,
			precedence: null
		});
	}
	function preloadStylesheet(ownerDocument, key, preloadProps, state) {
		if (key = ownerDocument.querySelector("link[rel=\"preload\"][as=\"style\"][" + key + "]")) {
			if (!0 !== key[internalLoadPendingKey]) {
				state.loading = 1;
				return;
			}
		} else key = ownerDocument.createElement("link"), key[internalLoadPendingKey] = !0, key.onload = key.onerror = clearPendingLoadOnNode.bind(null, key), setInitialProperties(key, "link", preloadProps), markNodeAsHoistable(key), ownerDocument.head.appendChild(key);
		state.preload = key;
		key.addEventListener("load", function() {
			return state.loading |= 1;
		});
		key.addEventListener("error", function() {
			return state.loading |= 2;
		});
	}
	function getScriptKey(src) {
		return "[src=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(src) + "\"]";
	}
	function getScriptSelectorFromKey(key) {
		return "script[async]" + key;
	}
	function acquireResource(hoistableRoot, resource, props) {
		resource.count++;
		if (null === resource.instance) switch (resource.type) {
			case "style":
				var instance = hoistableRoot.querySelector("style[data-href~=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(props.href) + "\"]");
				if (instance) return resource.instance = instance, markNodeAsHoistable(instance), instance;
				var styleProps = assign({}, props, {
					"data-href": props.href,
					"data-precedence": props.precedence,
					href: null,
					precedence: null
				});
				instance = (hoistableRoot.ownerDocument || hoistableRoot).createElement("style");
				markNodeAsHoistable(instance);
				setInitialProperties(instance, "style", styleProps);
				insertStylesheet(instance, props.precedence, hoistableRoot);
				return resource.instance = instance;
			case "stylesheet":
				styleProps = getStyleKey(props.href);
				var instance$274 = hoistableRoot.querySelector(getStylesheetSelectorFromKey(styleProps));
				if (instance$274) return resource.state.loading |= 4, resource.instance = instance$274, markNodeAsHoistable(instance$274), instance$274;
				instance = stylesheetPropsFromRawProps(props);
				(styleProps = preloadPropsMap.get(styleProps)) && adoptPreloadPropsForStylesheet(instance, styleProps);
				instance$274 = (hoistableRoot.ownerDocument || hoistableRoot).createElement("link");
				markNodeAsHoistable(instance$274);
				var linkInstance = instance$274;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance$274, "link", instance);
				resource.state.loading |= 4;
				insertStylesheet(instance$274, props.precedence, hoistableRoot);
				return resource.instance = instance$274;
			case "script":
				instance$274 = getScriptKey(props.src);
				if (styleProps = hoistableRoot.querySelector(getScriptSelectorFromKey(instance$274))) return resource.instance = styleProps, markNodeAsHoistable(styleProps), styleProps;
				instance = props;
				if (styleProps = preloadPropsMap.get(instance$274)) instance = assign({}, props), adoptPreloadPropsForScript(instance, styleProps);
				hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
				styleProps = hoistableRoot.createElement("script");
				markNodeAsHoistable(styleProps);
				setInitialProperties(styleProps, "link", instance);
				hoistableRoot.head.appendChild(styleProps);
				return resource.instance = styleProps;
			case "void": return null;
			default: throw Error(formatProdErrorMessage(443, resource.type));
		}
		else "stylesheet" === resource.type && 0 === (resource.state.loading & 4) && (instance = resource.instance, resource.state.loading |= 4, insertStylesheet(instance, props.precedence, hoistableRoot));
		return resource.instance;
	}
	function insertStylesheet(instance, precedence, root) {
		for (var nodes = root.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), last = nodes.length ? nodes[nodes.length - 1] : null, prior = last, i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			if (node.dataset.precedence === precedence) prior = node;
			else if (prior !== last) break;
		}
		prior ? prior.parentNode.insertBefore(instance, prior.nextSibling) : (precedence = 9 === root.nodeType ? root.head : root, precedence.insertBefore(instance, precedence.firstChild));
	}
	function adoptPreloadPropsForStylesheet(stylesheetProps, preloadProps) {
		stylesheetProps.crossOrigin ??= preloadProps.crossOrigin;
		stylesheetProps.referrerPolicy ??= preloadProps.referrerPolicy;
		stylesheetProps.title ??= preloadProps.title;
	}
	function adoptPreloadPropsForScript(scriptProps, preloadProps) {
		scriptProps.crossOrigin ??= preloadProps.crossOrigin;
		scriptProps.referrerPolicy ??= preloadProps.referrerPolicy;
		scriptProps.integrity ??= preloadProps.integrity;
	}
	var tagCaches = null;
	function getHydratableHoistableCache(type, keyAttribute, ownerDocument) {
		if (null === tagCaches) {
			var cache = /* @__PURE__ */ new Map();
			var caches = tagCaches = /* @__PURE__ */ new Map();
			caches.set(ownerDocument, cache);
		} else caches = tagCaches, cache = caches.get(ownerDocument), cache || (cache = /* @__PURE__ */ new Map(), caches.set(ownerDocument, cache));
		if (cache.has(type)) return cache;
		cache.set(type, null);
		ownerDocument = ownerDocument.getElementsByTagName(type);
		for (caches = 0; caches < ownerDocument.length; caches++) {
			var node = ownerDocument[caches];
			if (!(node[internalHoistableMarker] || node[internalInstanceKey] || "link" === type && "stylesheet" === node.getAttribute("rel")) && "http://www.w3.org/2000/svg" !== node.namespaceURI) {
				var nodeKey = node.getAttribute(keyAttribute) || "";
				nodeKey = type + nodeKey;
				var existing = cache.get(nodeKey);
				existing ? existing.push(node) : cache.set(nodeKey, [node]);
			}
		}
		return cache;
	}
	function mountHoistable(hoistableRoot, type, instance) {
		hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
		hoistableRoot.head.insertBefore(instance, "title" === type ? hoistableRoot.querySelector("head > title") : null);
	}
	function isHostHoistableType(type, props, hostContext) {
		if (1 === hostContext || null != props.itemProp) return !1;
		switch (type) {
			case "meta":
			case "title": return !0;
			case "style":
				if ("string" !== typeof props.precedence || "string" !== typeof props.href || "" === props.href) break;
				return !0;
			case "link":
				if ("string" !== typeof props.rel || "string" !== typeof props.href || "" === props.href || props.onLoad || props.onError) break;
				switch (props.rel) {
					case "stylesheet": return type = props.disabled, "string" === typeof props.precedence && null == type;
					default: return !0;
				}
			case "script": if (props.async && "function" !== typeof props.async && "symbol" !== typeof props.async && !props.onLoad && !props.onError && props.src && "string" === typeof props.src) return !0;
		}
		return !1;
	}
	function maySuspendCommit(type, props) {
		return "img" === type && null != props.src && "" !== props.src && null == props.onLoad && "lazy" !== props.loading;
	}
	function preloadResource(resource) {
		return "stylesheet" === resource.type && 0 === (resource.state.loading & 3) ? !1 : !0;
	}
	function estimateImageBytes(instance) {
		return (instance.width || 100) * (instance.height || 100) * ("number" === typeof devicePixelRatio ? devicePixelRatio : 1) * .25;
	}
	function suspendInstance(state, instance) {
		"function" === typeof instance.decode && (state.imgCount++, instance.complete || (state.imgBytes += estimateImageBytes(instance), state.suspenseyImages.push(instance)), state = onUnsuspendImg.bind(state), instance.decode().then(state, state));
	}
	function suspendResource(state, hoistableRoot, resource, props) {
		if ("stylesheet" === resource.type && ("string" !== typeof props.media || !1 !== matchMedia(props.media).matches) && 0 === (resource.state.loading & 4)) {
			if (null === resource.instance) {
				var key = getStyleKey(props.href), instance = hoistableRoot.querySelector(getStylesheetSelectorFromKey(key));
				if (instance) {
					hoistableRoot = instance._p;
					null !== hoistableRoot && "object" === typeof hoistableRoot && "function" === typeof hoistableRoot.then && (state.count++, state = onUnsuspend.bind(state), hoistableRoot.then(state, state));
					resource.state.loading |= 4;
					resource.instance = instance;
					markNodeAsHoistable(instance);
					return;
				}
				instance = hoistableRoot.ownerDocument || hoistableRoot;
				props = stylesheetPropsFromRawProps(props);
				(key = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(props, key);
				instance = instance.createElement("link");
				markNodeAsHoistable(instance);
				var linkInstance = instance;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance, "link", props);
				resource.instance = instance;
			}
			null === state.stylesheets && (state.stylesheets = /* @__PURE__ */ new Map());
			state.stylesheets.set(resource, hoistableRoot);
			(hoistableRoot = resource.state.preload) && 0 === (resource.state.loading & 3) && (state.count++, resource = onUnsuspend.bind(state), hoistableRoot.addEventListener("load", resource), hoistableRoot.addEventListener("error", resource));
		}
	}
	var estimatedBytesWithinLimit = 0;
	function waitForCommitToBeReady(state, timeoutOffset) {
		state.stylesheets && 0 === state.count && insertSuspendedStylesheets(state, state.stylesheets);
		return 0 < state.count || 0 < state.imgCount ? function(commit) {
			var stylesheetTimer = setTimeout(function() {
				state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets);
				if (state.unsuspend) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, 6e4 + timeoutOffset);
			0 < state.imgBytes && 0 === estimatedBytesWithinLimit && (estimatedBytesWithinLimit = 62500 * estimateBandwidth());
			var imgTimer = setTimeout(function() {
				state.waitingForImages = !1;
				if (0 === state.count && (state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets), state.unsuspend)) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, (state.imgBytes > estimatedBytesWithinLimit ? 50 : 800) + timeoutOffset);
			state.unsuspend = commit;
			return function() {
				state.unsuspend = null;
				clearTimeout(stylesheetTimer);
				clearTimeout(imgTimer);
			};
		} : null;
	}
	function checkIfFullyUnsuspended(state) {
		if (0 === state.count && (0 === state.imgCount || !state.waitingForImages)) {
			if (state.stylesheets) insertSuspendedStylesheets(state, state.stylesheets);
			else if (state.unsuspend) {
				var unsuspend = state.unsuspend;
				state.unsuspend = null;
				unsuspend();
			}
		}
	}
	function onUnsuspend() {
		this.count--;
		checkIfFullyUnsuspended(this);
	}
	function onUnsuspendImg() {
		this.imgCount--;
		checkIfFullyUnsuspended(this);
	}
	var precedencesByRoot = null;
	function insertSuspendedStylesheets(state, resources) {
		state.stylesheets = null;
		null !== state.unsuspend && (state.count++, precedencesByRoot = /* @__PURE__ */ new Map(), resources.forEach(insertStylesheetIntoRoot, state), precedencesByRoot = null, onUnsuspend.call(state));
	}
	function insertStylesheetIntoRoot(root, resource) {
		if (!(resource.state.loading & 4)) {
			var precedences = precedencesByRoot.get(root);
			if (precedences) var last = precedences.get(null);
			else {
				precedences = /* @__PURE__ */ new Map();
				precedencesByRoot.set(root, precedences);
				for (var nodes = root.querySelectorAll("link[data-precedence],style[data-precedence]"), i = 0; i < nodes.length; i++) {
					var node = nodes[i];
					if ("LINK" === node.nodeName || "not all" !== node.getAttribute("media")) precedences.set(node.dataset.precedence, node), last = node;
				}
				last && precedences.set(null, last);
			}
			nodes = resource.instance;
			node = nodes.getAttribute("data-precedence");
			i = precedences.get(node) || last;
			i === last && precedences.set(null, nodes);
			precedences.set(node, nodes);
			this.count++;
			last = onUnsuspend.bind(this);
			nodes.addEventListener("load", last);
			nodes.addEventListener("error", last);
			i ? i.parentNode.insertBefore(nodes, i.nextSibling) : (root = 9 === root.nodeType ? root.head : root, root.insertBefore(nodes, root.firstChild));
			resource.state.loading |= 4;
		}
	}
	var HostTransitionContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Provider: null,
		Consumer: null,
		_currentValue: sharedNotPendingObject,
		_currentValue2: sharedNotPendingObject,
		_threadCount: 0
	};
	function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
		this.tag = 1;
		this.containerInfo = containerInfo;
		this.pingCache = this.current = this.pendingChildren = null;
		this.timeoutHandle = -1;
		this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
		this.callbackPriority = 0;
		this.expirationTimes = createLaneMap(-1);
		this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
		this.entanglements = createLaneMap(0);
		this.hiddenUpdates = createLaneMap(null);
		this.identifierPrefix = identifierPrefix;
		this.onUncaughtError = onUncaughtError;
		this.onCaughtError = onCaughtError;
		this.onRecoverableError = onRecoverableError;
		this.pooledCache = null;
		this.pooledCacheLanes = 0;
		this.formState = formState;
		this.transitionTypes = null;
		this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
		containerInfo = new FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState);
		tag = 1;
		!0 === isStrictMode && (tag |= 24);
		isStrictMode = createFiberImplClass(3, null, null, tag);
		containerInfo.current = isStrictMode;
		isStrictMode.stateNode = containerInfo;
		tag = createCache();
		tag.refCount++;
		containerInfo.pooledCache = tag;
		tag.refCount++;
		isStrictMode.memoizedState = {
			element: initialChildren,
			isDehydrated: hydrate,
			cache: tag
		};
		initializeUpdateQueue(isStrictMode);
		return containerInfo;
	}
	function getContextForSubtree(parentComponent) {
		if (!parentComponent) return emptyContextObject;
		parentComponent = emptyContextObject;
		return parentComponent;
	}
	function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
		parentComponent = getContextForSubtree(parentComponent);
		null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
		container = createUpdate(lane);
		container.payload = { element };
		callback = void 0 === callback ? null : callback;
		null !== callback && (container.callback = callback);
		element = enqueueUpdate(rootFiber, container, lane);
		null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
	}
	function markRetryLaneImpl(fiber, retryLane) {
		fiber = fiber.memoizedState;
		if (null !== fiber && null !== fiber.dehydrated) {
			var a = fiber.retryLane;
			fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
		}
	}
	function markRetryLaneIfNotHydrated(fiber, retryLane) {
		markRetryLaneImpl(fiber, retryLane);
		(fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
	}
	function attemptContinuousHydration(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var root = enqueueConcurrentRenderForLane(fiber, 67108864);
			null !== root && scheduleUpdateOnFiber(root, fiber, 67108864);
			markRetryLaneIfNotHydrated(fiber, 67108864);
		}
	}
	function attemptHydrationAtCurrentPriority(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var lane = requestUpdateLane();
			lane = getBumpedLaneForHydrationByLane(lane);
			var root = enqueueConcurrentRenderForLane(fiber, lane);
			null !== root && scheduleUpdateOnFiber(root, fiber, lane);
			markRetryLaneIfNotHydrated(fiber, lane);
		}
	}
	var _enabled = !0;
	function dispatchDiscreteEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 2, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchContinuousEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 8, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchEvent(domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (_enabled) {
			var blockedOn = findInstanceBlockingEvent(nativeEvent);
			if (null === blockedOn) dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer), clearIfContinuousEvent(domEventName, nativeEvent);
			else if (queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)) nativeEvent.stopPropagation();
			else if (clearIfContinuousEvent(domEventName, nativeEvent), eventSystemFlags & 4 && -1 < discreteReplayableEvents.indexOf(domEventName)) {
				for (; null !== blockedOn;) {
					var fiber = getInstanceFromNode(blockedOn);
					if (null !== fiber) switch (fiber.tag) {
						case 3:
							fiber = fiber.stateNode;
							if (fiber.current.memoizedState.isDehydrated) {
								var lanes = getHighestPriorityLanes(fiber.pendingLanes);
								if (0 !== lanes) {
									var root = fiber;
									root.pendingLanes |= 2;
									for (root.entangledLanes |= 2; lanes;) {
										var lane = 1 << 31 - clz32(lanes);
										root.entanglements[1] |= lane;
										lanes &= ~lane;
									}
									ensureRootIsScheduled(fiber);
									0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0, !1));
								}
							}
							break;
						case 31:
						case 13: root = enqueueConcurrentRenderForLane(fiber, 2), null !== root && scheduleUpdateOnFiber(root, fiber, 2), flushSyncWork$1(), markRetryLaneIfNotHydrated(fiber, 2);
					}
					fiber = findInstanceBlockingEvent(nativeEvent);
					null === fiber && dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer);
					if (fiber === blockedOn) break;
					blockedOn = fiber;
				}
				null !== blockedOn && nativeEvent.stopPropagation();
			} else dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, null, targetContainer);
		}
	}
	function findInstanceBlockingEvent(nativeEvent) {
		nativeEvent = getEventTarget(nativeEvent);
		return findInstanceBlockingTarget(nativeEvent);
	}
	var return_targetInst = null;
	function findInstanceBlockingTarget(targetNode) {
		return_targetInst = null;
		targetNode = getClosestInstanceFromNode(targetNode);
		if (null !== targetNode) {
			var nearestMounted = getNearestMountedFiber(targetNode);
			if (null === nearestMounted) targetNode = null;
			else {
				var tag = nearestMounted.tag;
				if (13 === tag) {
					targetNode = getSuspenseInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (31 === tag) {
					targetNode = getActivityInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (3 === tag) {
					if (nearestMounted.stateNode.current.memoizedState.isDehydrated) return 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					targetNode = null;
				} else nearestMounted !== targetNode && (targetNode = null);
			}
		}
		return_targetInst = targetNode;
		return null;
	}
	function getEventPriority(domEventName) {
		switch (domEventName) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (getCurrentPriorityLevel()) {
				case ImmediatePriority: return 2;
				case UserBlockingPriority: return 8;
				case NormalPriority$1:
				case LowPriority: return 32;
				case IdlePriority: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hasScheduledReplayAttempt = !1;
	var queuedFocus = null;
	var queuedDrag = null;
	var queuedMouse = null;
	var queuedPointers = /* @__PURE__ */ new Map();
	var queuedPointerCaptures = /* @__PURE__ */ new Map();
	var queuedExplicitHydrationTargets = [];
	var discreteReplayableEvents = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function clearIfContinuousEvent(domEventName, nativeEvent) {
		switch (domEventName) {
			case "focusin":
			case "focusout":
				queuedFocus = null;
				break;
			case "dragenter":
			case "dragleave":
				queuedDrag = null;
				break;
			case "mouseover":
			case "mouseout":
				queuedMouse = null;
				break;
			case "pointerover":
			case "pointerout":
				queuedPointers.delete(nativeEvent.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": queuedPointerCaptures.delete(nativeEvent.pointerId);
		}
	}
	function accumulateOrCreateContinuousQueuedReplayableEvent(existingQueuedEvent, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (null === existingQueuedEvent || existingQueuedEvent.nativeEvent !== nativeEvent) return existingQueuedEvent = {
			blockedOn,
			domEventName,
			eventSystemFlags,
			nativeEvent,
			targetContainers: [targetContainer]
		}, null !== blockedOn && (blockedOn = getInstanceFromNode(blockedOn), null !== blockedOn && attemptContinuousHydration(blockedOn)), existingQueuedEvent;
		existingQueuedEvent.eventSystemFlags |= eventSystemFlags;
		blockedOn = existingQueuedEvent.targetContainers;
		null !== targetContainer && -1 === blockedOn.indexOf(targetContainer) && blockedOn.push(targetContainer);
		return existingQueuedEvent;
	}
	function queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		switch (domEventName) {
			case "focusin": return queuedFocus = accumulateOrCreateContinuousQueuedReplayableEvent(queuedFocus, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "dragenter": return queuedDrag = accumulateOrCreateContinuousQueuedReplayableEvent(queuedDrag, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "mouseover": return queuedMouse = accumulateOrCreateContinuousQueuedReplayableEvent(queuedMouse, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "pointerover":
				var pointerId = nativeEvent.pointerId;
				queuedPointers.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointers.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent));
				return !0;
			case "gotpointercapture": return pointerId = nativeEvent.pointerId, queuedPointerCaptures.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointerCaptures.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)), !0;
		}
		return !1;
	}
	function attemptExplicitHydrationTarget(queuedTarget) {
		var targetInst = getClosestInstanceFromNode(queuedTarget.target);
		if (null !== targetInst) {
			var nearestMounted = getNearestMountedFiber(targetInst);
			if (null !== nearestMounted) {
				if (targetInst = nearestMounted.tag, 13 === targetInst) {
					if (targetInst = getSuspenseInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (31 === targetInst) {
					if (targetInst = getActivityInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (3 === targetInst && nearestMounted.stateNode.current.memoizedState.isDehydrated) {
					queuedTarget.blockedOn = 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					return;
				}
			}
		}
		queuedTarget.blockedOn = null;
	}
	function attemptReplayContinuousQueuedEvent(queuedEvent) {
		if (null !== queuedEvent.blockedOn) return !1;
		for (var targetContainers = queuedEvent.targetContainers; 0 < targetContainers.length;) {
			var nextBlockedOn = findInstanceBlockingEvent(queuedEvent.nativeEvent);
			if (null === nextBlockedOn) {
				nextBlockedOn = queuedEvent.nativeEvent;
				var nativeEventClone = new nextBlockedOn.constructor(nextBlockedOn.type, nextBlockedOn);
				currentReplayingEvent = nativeEventClone;
				nextBlockedOn.target.dispatchEvent(nativeEventClone);
				currentReplayingEvent = null;
			} else return targetContainers = getInstanceFromNode(nextBlockedOn), null !== targetContainers && attemptContinuousHydration(targetContainers), queuedEvent.blockedOn = nextBlockedOn, !1;
			targetContainers.shift();
		}
		return !0;
	}
	function attemptReplayContinuousQueuedEventInMap(queuedEvent, key, map) {
		attemptReplayContinuousQueuedEvent(queuedEvent) && map.delete(key);
	}
	function replayUnblockedEvents() {
		hasScheduledReplayAttempt = !1;
		null !== queuedFocus && attemptReplayContinuousQueuedEvent(queuedFocus) && (queuedFocus = null);
		null !== queuedDrag && attemptReplayContinuousQueuedEvent(queuedDrag) && (queuedDrag = null);
		null !== queuedMouse && attemptReplayContinuousQueuedEvent(queuedMouse) && (queuedMouse = null);
		queuedPointers.forEach(attemptReplayContinuousQueuedEventInMap);
		queuedPointerCaptures.forEach(attemptReplayContinuousQueuedEventInMap);
	}
	function scheduleCallbackIfUnblocked(queuedEvent, unblocked) {
		queuedEvent.blockedOn === unblocked && (queuedEvent.blockedOn = null, hasScheduledReplayAttempt || (hasScheduledReplayAttempt = !0, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, replayUnblockedEvents)));
	}
	var lastScheduledReplayQueue = null;
	function scheduleReplayQueueIfNeeded(formReplayingQueue) {
		lastScheduledReplayQueue !== formReplayingQueue && (lastScheduledReplayQueue = formReplayingQueue, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, function() {
			lastScheduledReplayQueue === formReplayingQueue && (lastScheduledReplayQueue = null);
			for (var i = 0; i < formReplayingQueue.length; i += 3) {
				var form = formReplayingQueue[i], submitterOrAction = formReplayingQueue[i + 1], formData = formReplayingQueue[i + 2];
				if ("function" !== typeof submitterOrAction) if (null === findInstanceBlockingTarget(submitterOrAction || form)) continue;
				else break;
				var formInst = getInstanceFromNode(form);
				null !== formInst && (formReplayingQueue.splice(i, 3), i -= 3, startHostTransition(formInst, {
					pending: !0,
					data: formData,
					method: form.method,
					action: submitterOrAction
				}, submitterOrAction, formData));
			}
		}));
	}
	function retryIfBlockedOn(unblocked) {
		function unblock(queuedEvent) {
			return scheduleCallbackIfUnblocked(queuedEvent, unblocked);
		}
		null !== queuedFocus && scheduleCallbackIfUnblocked(queuedFocus, unblocked);
		null !== queuedDrag && scheduleCallbackIfUnblocked(queuedDrag, unblocked);
		null !== queuedMouse && scheduleCallbackIfUnblocked(queuedMouse, unblocked);
		queuedPointers.forEach(unblock);
		queuedPointerCaptures.forEach(unblock);
		for (var i = 0; i < queuedExplicitHydrationTargets.length; i++) {
			var queuedTarget = queuedExplicitHydrationTargets[i];
			queuedTarget.blockedOn === unblocked && (queuedTarget.blockedOn = null);
		}
		for (; 0 < queuedExplicitHydrationTargets.length && (i = queuedExplicitHydrationTargets[0], null === i.blockedOn);) attemptExplicitHydrationTarget(i), null === i.blockedOn && queuedExplicitHydrationTargets.shift();
		i = (unblocked.ownerDocument || unblocked).$$reactFormReplay;
		if (null != i) for (queuedTarget = 0; queuedTarget < i.length; queuedTarget += 3) {
			var form = i[queuedTarget], submitterOrAction = i[queuedTarget + 1], formProps = form[internalPropsKey] || null;
			if ("function" === typeof submitterOrAction) formProps || scheduleReplayQueueIfNeeded(i);
			else if (formProps) {
				var action = null;
				if (submitterOrAction && submitterOrAction.hasAttribute("formAction")) {
					if (form = submitterOrAction, formProps = submitterOrAction[internalPropsKey] || null) action = formProps.formAction;
					else if (null !== findInstanceBlockingTarget(form)) continue;
				} else action = formProps.action;
				"function" === typeof action ? i[queuedTarget + 1] = action : (i.splice(queuedTarget, 3), queuedTarget -= 3);
				scheduleReplayQueueIfNeeded(i);
			}
		}
	}
	function defaultOnDefaultTransitionIndicator() {
		function handleNavigate(event) {
			event.canIntercept && "react-transition" === event.info && event.intercept({
				handler: function() {
					return new Promise(function(resolve) {
						return pendingResolve = resolve;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function handleNavigateComplete() {
			null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			isCancelled || setTimeout(startFakeNavigation, 20);
		}
		function startFakeNavigation() {
			if (!isCancelled && !navigation.transition) {
				var currentEntry = navigation.currentEntry;
				currentEntry && null != currentEntry.url && navigation.navigate(currentEntry.url, {
					state: currentEntry.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if ("object" === typeof navigation) {
			var isCancelled = !1, pendingResolve = null;
			navigation.addEventListener("navigate", handleNavigate);
			navigation.addEventListener("navigatesuccess", handleNavigateComplete);
			navigation.addEventListener("navigateerror", handleNavigateComplete);
			setTimeout(startFakeNavigation, 100);
			return function() {
				isCancelled = !0;
				navigation.removeEventListener("navigate", handleNavigate);
				navigation.removeEventListener("navigatesuccess", handleNavigateComplete);
				navigation.removeEventListener("navigateerror", handleNavigateComplete);
				null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			};
		}
	}
	function ReactDOMRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.render = ReactDOMRoot.prototype.render = function(children) {
		var root = this._internalRoot;
		if (null === root) throw Error(formatProdErrorMessage(409));
		updateContainerImpl(root.current, requestUpdateLane(), children, root, null, null);
	};
	ReactDOMHydrationRoot.prototype.unmount = ReactDOMRoot.prototype.unmount = function() {
		var root = this._internalRoot;
		if (null !== root) {
			this._internalRoot = null;
			var container = root.containerInfo;
			updateContainerImpl(root.current, 2, null, root, null, null);
			flushSyncWork$1();
			container[internalContainerInstanceKey] = null;
		}
	};
	function ReactDOMHydrationRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.unstable_scheduleHydration = function(target) {
		if (target) {
			var updatePriority = resolveUpdatePriority();
			target = {
				blockedOn: null,
				target,
				priority: updatePriority
			};
			for (var i = 0; i < queuedExplicitHydrationTargets.length && 0 !== updatePriority && updatePriority < queuedExplicitHydrationTargets[i].priority; i++);
			queuedExplicitHydrationTargets.splice(i, 0, target);
			0 === i && attemptExplicitHydrationTarget(target);
		}
	};
	var isomorphicReactPackageVersion$jscomp$inline_2043 = React.version;
	if ("19.3.1" !== isomorphicReactPackageVersion$jscomp$inline_2043) throw Error(formatProdErrorMessage(527, isomorphicReactPackageVersion$jscomp$inline_2043, "19.3.1"));
	ReactDOMSharedInternals.findDOMNode = function(componentOrElement) {
		var fiber = componentOrElement._reactInternals;
		if (void 0 === fiber) {
			if ("function" === typeof componentOrElement.render) throw Error(formatProdErrorMessage(188));
			componentOrElement = Object.keys(componentOrElement).join(",");
			throw Error(formatProdErrorMessage(268, componentOrElement));
		}
		componentOrElement = findCurrentFiberUsingSlowPath(fiber);
		componentOrElement = null !== componentOrElement ? findCurrentHostFiberImpl(componentOrElement) : null;
		componentOrElement = null === componentOrElement ? null : componentOrElement.stateNode;
		return componentOrElement;
	};
	var internals$jscomp$inline_2586 = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: ReactSharedInternals,
		reconcilerVersion: "19.3.1"
	};
	if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
		var hook$jscomp$inline_2587 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!hook$jscomp$inline_2587.isDisabled && hook$jscomp$inline_2587.supportsFiber) try {
			rendererID = hook$jscomp$inline_2587.inject(internals$jscomp$inline_2586), injectedHook = hook$jscomp$inline_2587;
		} catch (err) {}
	}
	exports.createRoot = function(container, options) {
		if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
		var isStrictMode = !1, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError;
		null !== options && void 0 !== options && (!0 === options.unstable_strictMode && (isStrictMode = !0), void 0 !== options.identifierPrefix && (identifierPrefix = options.identifierPrefix), void 0 !== options.onUncaughtError && (onUncaughtError = options.onUncaughtError), void 0 !== options.onCaughtError && (onCaughtError = options.onCaughtError), void 0 !== options.onRecoverableError && (onRecoverableError = options.onRecoverableError));
		options = createFiberRoot(container, 1, !1, null, null, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, defaultOnDefaultTransitionIndicator);
		container[internalContainerInstanceKey] = options.current;
		listenToAllSupportedEvents(container);
		return new ReactDOMRoot(options);
	};
}));
// node_modules/react-dom/client.js
var require_client = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_client_production();
}));
// node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();
// node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
function toLucideIconData(iconName, iconNode, aliases = []) {
	if (iconNode == null) throw new Error("[lucide]: iconNode is required when icon name is used");
	return {
		name: toKebabCase(iconName),
		size: 24,
		node: iconNode,
		...aliases.length > 0 ? { aliases } : {}
	};
}
// node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
var toCamelCase = (string) => {
	let out = "";
	let upperNext = false;
	for (const ch of string) {
		if (ch === "-" || ch === "_" || ch <= " ") {
			upperNext = out.length > 0;
			continue;
		}
		if (out.length === 0) out += ch.toLowerCase();
		else out += upperNext ? ch.toUpperCase() : ch;
		upperNext = false;
	}
	return out;
};
// node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
// node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
var mergeClasses = (...classes) => {
	const tokens = /* @__PURE__ */ new Set();
	for (const cls of classes) {
		if (typeof cls !== "string") continue;
		for (const token of cls.split(/\s+/)) if (token) tokens.add(token);
	}
	return [...tokens].join(" ");
};
// node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": 2,
	"stroke-linecap": "round",
	"stroke-linejoin": "round"
};
// node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
function isDefined(value) {
	return value !== null && value !== void 0;
}
function buildLucideIconNode(icon, params = {}) {
	const attributeNames = params.attributeNames ?? {};
	const getAttributeName = (attributeName) => attributeNames[attributeName] ?? attributeName;
	const viewBoxWidth = icon.size ?? icon.width ?? defaultAttributes["width"];
	const viewBoxHeight = icon.size ?? icon.height ?? defaultAttributes["height"];
	const aliasClassNames = icon.aliases?.filter((alias) => typeof alias === "string" && alias.trim() !== "").map((alias) => `lucide-${alias}`) ?? [];
	const iconClassNames = [...icon.name ? [`lucide-${icon.name}`] : [], ...aliasClassNames];
	const classNamesFromClassName = params.className?.split(" ").filter(Boolean) ?? [];
	const className = params.includeDefaultClasses === false ? mergeClasses(...classNamesFromClassName) : mergeClasses("lucide", ...iconClassNames, ...classNamesFromClassName);
	let calculatedStrokeWidth = params.strokeWidth ?? defaultAttributes["stroke-width"];
	if (params.absoluteStrokeWidth) {
		const scaled = Number(calculatedStrokeWidth) * Number(icon.size ?? icon.width ?? defaultAttributes["width"]) / Number(params.size ?? params.width ?? defaultAttributes["width"]);
		if (Number.isFinite(scaled)) calculatedStrokeWidth = scaled;
	}
	return [
		"svg",
		{
			...Object.entries(defaultAttributes).reduce((attrs, [attrName, value]) => {
				attrs[getAttributeName(attrName)] = value;
				return attrs;
			}, {}),
			..."color" in params && params.color && { [getAttributeName("stroke")]: params.color },
			..."size" in params && isDefined(params.size) && {
				[getAttributeName("width")]: params.size,
				[getAttributeName("height")]: params.size
			},
			..."width" in params && isDefined(params.width) && { [getAttributeName("width")]: params.width },
			..."height" in params && isDefined(params.height) && { [getAttributeName("height")]: params.height },
			[getAttributeName("stroke-width")]: calculatedStrokeWidth,
			...className && { [getAttributeName("class")]: className },
			[getAttributeName("viewBox")]: `0 0 ${viewBoxWidth} ${viewBoxHeight}`,
			...params.hasA11yProp === false ? { [getAttributeName("aria-hidden")]: "true" } : {},
			..."attributes" in params && params.attributes
		},
		icon.node.map((child) => {
			const [name, attrs, children] = child;
			const nextAttrs = params.nonScalingStroke ? {
				[getAttributeName("vector-effect")]: "non-scaling-stroke",
				...attrs
			} : attrs;
			return children ? [
				name,
				nextAttrs,
				children
			] : [name, nextAttrs];
		})
	];
}
// node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
function buildLucideIconForReact(icon, params = {}) {
	return buildLucideIconNode(icon, {
		...params,
		attributeNames: {
			...params.attributeNames,
			class: "className",
			"stroke-width": "strokeWidth",
			"stroke-linecap": "strokeLinecap",
			"stroke-linejoin": "strokeLinejoin",
			"vector-effect": "vectorEffect"
		}
	});
}
// node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
var hasA11yProp = (props) => {
	if (props == null || typeof props !== "object") return false;
	for (const prop in props) if (Object.prototype.hasOwnProperty.call(props, prop) && (prop.startsWith("aria-") || prop === "role" || prop === "title") && props[prop] != null) return true;
	return false;
};
// node_modules/lucide-react/dist/esm/context.mjs
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var LucideContext = (0, import_react.createContext)({});
var useLucideContext = () => (0, import_react.useContext)(LucideContext);
// node_modules/lucide-react/dist/esm/Icon.mjs
/**
* @license lucide-react v1.89.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Icon = (0, import_react.forwardRef)(({ color, size, width, height, strokeWidth, absoluteStrokeWidth, nonScalingStroke, className = "", children, iconNode = [], icon = {
	node: iconNode,
	aliases: [],
	size: 24
}, ...rest }, ref) => {
	const { size: contextSize = 24, strokeWidth: contextStrokeWidth = 2, absoluteStrokeWidth: contextAbsoluteStrokeWidth = false, nonScalingStroke: contextNonScalingStroke = false, color: contextColor = "currentColor", className: contextClass = "" } = useLucideContext() ?? {};
	const hasAccessibleProp = hasA11yProp(rest);
	const [name, svgAttributes, builtIconNode = []] = buildLucideIconForReact(icon, {
		color: color ?? contextColor,
		width: width ?? size ?? contextSize,
		height: height ?? size ?? contextSize,
		strokeWidth: strokeWidth ?? contextStrokeWidth,
		absoluteStrokeWidth: absoluteStrokeWidth ?? contextAbsoluteStrokeWidth,
		nonScalingStroke: nonScalingStroke ?? contextNonScalingStroke,
		className: mergeClasses(contextClass, className),
		hasA11yProp: hasAccessibleProp,
		attributes: rest
	});
	return (0, import_react.createElement)(name, {
		ref,
		...svgAttributes
	}, [...builtIconNode.map(([tag, attrs]) => (0, import_react.createElement)(tag, attrs)), ...Array.isArray(children) ? children : [children]]);
});
// node_modules/lucide-react/dist/esm/createLucideIcon.mjs
function createLucideIcon(iconDataOrName, iconNode = [], aliases = []) {
	const iconData = typeof iconDataOrName === "string" ? toLucideIconData(iconDataOrName, iconNode, aliases) : iconDataOrName;
	const Component = (0, import_react.forwardRef)(({ className, ...props }, ref) => (0, import_react.createElement)(Icon, {
		ref,
		icon: iconData,
		className,
		...props
	}));
	if (iconData.name) Component.displayName = toPascalCase(iconData.name);
	return Component;
}
// node_modules/lucide-react/dist/esm/icons/archive.mjs
var __iconData$40 = {
	name: "archive",
	size: 24,
	node: [
		["rect", {
			width: "20",
			height: "5",
			x: "2",
			y: "3",
			rx: "1",
			key: "1wp1u1"
		}],
		["path", {
			d: "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8",
			key: "1s80jp"
		}],
		["path", {
			d: "M10 12h4",
			key: "a56b0p"
		}]
	]
};
__iconData$40.node;
var Archive = createLucideIcon(__iconData$40);
// node_modules/lucide-react/dist/esm/icons/arrow-down.mjs
var __iconData$39 = {
	name: "arrow-down",
	size: 24,
	node: [["path", {
		d: "M12 5v14",
		key: "s699le"
	}], ["path", {
		d: "m19 12-7 7-7-7",
		key: "1idqje"
	}]]
};
__iconData$39.node;
var ArrowDown = createLucideIcon(__iconData$39);
// node_modules/lucide-react/dist/esm/icons/arrow-left.mjs
var __iconData$38 = {
	name: "arrow-left",
	size: 24,
	node: [["path", {
		d: "m12 19-7-7 7-7",
		key: "1l729n"
	}], ["path", {
		d: "M19 12H5",
		key: "x3x0zl"
	}]]
};
__iconData$38.node;
var ArrowLeft = createLucideIcon(__iconData$38);
// node_modules/lucide-react/dist/esm/icons/arrow-up.mjs
var __iconData$37 = {
	name: "arrow-up",
	size: 24,
	node: [["path", {
		d: "m5 12 7-7 7 7",
		key: "hav0vg"
	}], ["path", {
		d: "M12 19V5",
		key: "x0mq9r"
	}]]
};
__iconData$37.node;
var ArrowUp = createLucideIcon(__iconData$37);
// node_modules/lucide-react/dist/esm/icons/circle-check.mjs
var __iconData$36 = {
	name: "circle-check",
	size: 24,
	node: [["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}], ["path", {
		d: "m16 9-5.5 5.5L8 12",
		key: "xofnsj"
	}]],
	aliases: ["check-circle-2"]
};
__iconData$36.node;
var CircleCheck = createLucideIcon(__iconData$36);
// node_modules/lucide-react/dist/esm/icons/circle-exclamation-point.mjs
var __iconData$35 = {
	name: "circle-exclamation-point",
	size: 24,
	node: [
		["circle", {
			cx: "12",
			cy: "12",
			r: "10",
			key: "1mglay"
		}],
		["line", {
			x1: "12",
			x2: "12",
			y1: "8",
			y2: "12",
			key: "1pkeuh"
		}],
		["line", {
			x1: "12",
			x2: "12.01",
			y1: "16",
			y2: "16",
			key: "4dfq90"
		}]
	],
	aliases: ["alert-circle", "circle-alert"]
};
__iconData$35.node;
var CircleExclamationPoint = createLucideIcon(__iconData$35);
// node_modules/lucide-react/dist/esm/icons/circle-minus.mjs
var __iconData$34 = {
	name: "circle-minus",
	size: 24,
	node: [["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}], ["path", {
		d: "M8 12h8",
		key: "1wcyev"
	}]],
	aliases: ["minus-circle"]
};
__iconData$34.node;
var CircleMinus = createLucideIcon(__iconData$34);
// node_modules/lucide-react/dist/esm/icons/disc.mjs
var __iconData$33 = {
	name: "disc",
	size: 24,
	node: [["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}], ["circle", {
		cx: "12",
		cy: "12",
		r: "2",
		key: "1c9p78"
	}]]
};
__iconData$33.node;
var Disc = createLucideIcon(__iconData$33);
// node_modules/lucide-react/dist/esm/icons/download.mjs
var __iconData$32 = {
	name: "download",
	size: 24,
	node: [
		["path", {
			d: "M12 15V3",
			key: "m9g1x1"
		}],
		["path", {
			d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
			key: "ih7n3h"
		}],
		["path", {
			d: "m7 10 5 5 5-5",
			key: "brsn70"
		}]
	]
};
__iconData$32.node;
var Download = createLucideIcon(__iconData$32);
// node_modules/lucide-react/dist/esm/icons/external-link.mjs
var __iconData$31 = {
	name: "external-link",
	size: 24,
	node: [
		["path", {
			d: "M15 3h6v6",
			key: "1q9fwt"
		}],
		["path", {
			d: "M10 14 21 3",
			key: "gplh6r"
		}],
		["path", {
			d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
			key: "a6xqqp"
		}]
	]
};
__iconData$31.node;
var ExternalLink = createLucideIcon(__iconData$31);
// node_modules/lucide-react/dist/esm/icons/file-code-corner.mjs
var __iconData$30 = {
	name: "file-code-corner",
	size: 24,
	node: [
		["path", {
			d: "M4 12.15V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-3.35",
			key: "1wthlu"
		}],
		["path", {
			d: "M14 2v5a1 1 0 0 0 1 1h5",
			key: "wfsgrz"
		}],
		["path", {
			d: "m5 16-3 3 3 3",
			key: "331omg"
		}],
		["path", {
			d: "m9 22 3-3-3-3",
			key: "lsp7cz"
		}]
	],
	aliases: ["file-code-2"]
};
__iconData$30.node;
var FileCodeCorner = createLucideIcon(__iconData$30);
// node_modules/lucide-react/dist/esm/icons/file.mjs
var __iconData$29 = {
	name: "file",
	size: 24,
	node: [["path", {
		d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",
		key: "1oefj6"
	}], ["path", {
		d: "M14 2v5a1 1 0 0 0 1 1h5",
		key: "wfsgrz"
	}]]
};
__iconData$29.node;
var File = createLucideIcon(__iconData$29);
// node_modules/lucide-react/dist/esm/icons/film.mjs
var __iconData$28 = {
	name: "film",
	size: 24,
	node: [
		["rect", {
			width: "18",
			height: "18",
			x: "3",
			y: "3",
			rx: "2",
			key: "afitv7"
		}],
		["path", {
			d: "M7 3v18",
			key: "bbkbws"
		}],
		["path", {
			d: "M3 7.5h4",
			key: "zfgn84"
		}],
		["path", {
			d: "M3 12h18",
			key: "1i2n21"
		}],
		["path", {
			d: "M3 16.5h4",
			key: "1230mu"
		}],
		["path", {
			d: "M17 3v18",
			key: "in4fa5"
		}],
		["path", {
			d: "M17 7.5h4",
			key: "myr1c1"
		}],
		["path", {
			d: "M17 16.5h4",
			key: "go4c1d"
		}]
	]
};
__iconData$28.node;
var Film = createLucideIcon(__iconData$28);
// node_modules/lucide-react/dist/esm/icons/folder-input.mjs
var __iconData$27 = {
	name: "folder-input",
	size: 24,
	node: [
		["path", {
			d: "M2 13h8",
			key: "e3bqtz"
		}],
		["path", {
			d: "M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1",
			key: "fm4g5t"
		}],
		["path", {
			d: "m7 16 3-3-3-3",
			key: "x3q88a"
		}]
	]
};
__iconData$27.node;
var FolderInput = createLucideIcon(__iconData$27);
// node_modules/lucide-react/dist/esm/icons/folder-open.mjs
var __iconData$26 = {
	name: "folder-open",
	size: 24,
	node: [["path", {
		d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
		key: "usdka0"
	}]]
};
__iconData$26.node;
var FolderOpen = createLucideIcon(__iconData$26);
// node_modules/lucide-react/dist/esm/icons/folder-output.mjs
var __iconData$25 = {
	name: "folder-output",
	size: 24,
	node: [
		["path", {
			d: "M2 13h8",
			key: "e3bqtz"
		}],
		["path", {
			d: "M2 7.37V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-1.796-1",
			key: "1a258j"
		}],
		["path", {
			d: "m5 10-3 3 3 3",
			key: "1r8ie0"
		}]
	]
};
__iconData$25.node;
var FolderOutput = createLucideIcon(__iconData$25);
// node_modules/lucide-react/dist/esm/icons/folder.mjs
var __iconData$24 = {
	name: "folder",
	size: 24,
	node: [["path", {
		d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
		key: "1kt360"
	}]]
};
__iconData$24.node;
var Folder = createLucideIcon(__iconData$24);
// node_modules/lucide-react/dist/esm/icons/gamepad-2.mjs
var __iconData$23 = {
	name: "gamepad-2",
	size: 24,
	node: [
		["line", {
			x1: "6",
			x2: "10",
			y1: "11",
			y2: "11",
			key: "1gktln"
		}],
		["line", {
			x1: "8",
			x2: "8",
			y1: "9",
			y2: "13",
			key: "qnk9ow"
		}],
		["line", {
			x1: "15",
			x2: "15.01",
			y1: "12",
			y2: "12",
			key: "krot7o"
		}],
		["line", {
			x1: "18",
			x2: "18.01",
			y1: "10",
			y2: "10",
			key: "1lcuu1"
		}],
		["path", {
			d: "M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5",
			key: "lku51s"
		}]
	]
};
__iconData$23.node;
var Gamepad2 = createLucideIcon(__iconData$23);
// node_modules/lucide-react/dist/esm/icons/git-fork.mjs
var __iconData$22 = {
	name: "git-fork",
	size: 24,
	node: [
		["circle", {
			cx: "12",
			cy: "18",
			r: "3",
			key: "1mpf1b"
		}],
		["circle", {
			cx: "6",
			cy: "6",
			r: "3",
			key: "1lh9wr"
		}],
		["circle", {
			cx: "18",
			cy: "6",
			r: "3",
			key: "1h7g24"
		}],
		["path", {
			d: "M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9",
			key: "1uq4wg"
		}],
		["path", {
			d: "M12 12v3",
			key: "158kv8"
		}]
	]
};
__iconData$22.node;
var GitFork = createLucideIcon(__iconData$22);
// node_modules/lucide-react/dist/esm/icons/git-merge.mjs
var __iconData$21 = {
	name: "git-merge",
	size: 24,
	node: [
		["circle", {
			cx: "18",
			cy: "18",
			r: "3",
			key: "1xkwt0"
		}],
		["circle", {
			cx: "6",
			cy: "6",
			r: "3",
			key: "1lh9wr"
		}],
		["path", {
			d: "M6 21V9a9 9 0 0 0 9 9",
			key: "7kw0sc"
		}]
	]
};
__iconData$21.node;
var GitMerge = createLucideIcon(__iconData$21);
// node_modules/lucide-react/dist/esm/icons/hard-drive.mjs
var __iconData$20 = {
	name: "hard-drive",
	size: 24,
	node: [
		["path", {
			d: "M10 16h.01",
			key: "1bzywj"
		}],
		["path", {
			d: "M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
			key: "18tbho"
		}],
		["path", {
			d: "M21.946 12.013H2.054",
			key: "zqlbp7"
		}],
		["path", {
			d: "M6 16h.01",
			key: "1pmjb7"
		}]
	]
};
__iconData$20.node;
var HardDrive = createLucideIcon(__iconData$20);
// node_modules/lucide-react/dist/esm/icons/info.mjs
var __iconData$19 = {
	name: "info",
	size: 24,
	node: [
		["circle", {
			cx: "12",
			cy: "12",
			r: "10",
			key: "1mglay"
		}],
		["path", {
			d: "M12 16v-4",
			key: "1dtifu"
		}],
		["path", {
			d: "M12 8h.01",
			key: "e9boi3"
		}]
	]
};
__iconData$19.node;
var Info = createLucideIcon(__iconData$19);
// node_modules/lucide-react/dist/esm/icons/key-round.mjs
var __iconData$18 = {
	name: "key-round",
	size: 24,
	node: [["path", {
		d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",
		key: "1s6t7t"
	}], ["circle", {
		cx: "16.5",
		cy: "7.5",
		r: ".5",
		fill: "currentColor",
		key: "w0ekpg"
	}]]
};
__iconData$18.node;
var KeyRound = createLucideIcon(__iconData$18);
// node_modules/lucide-react/dist/esm/icons/layers.mjs
var __iconData$17 = {
	name: "layers",
	size: 24,
	node: [
		["path", {
			d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
			key: "zw3jo"
		}],
		["path", {
			d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
			key: "1wduqc"
		}],
		["path", {
			d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
			key: "kqbvx6"
		}]
	],
	aliases: ["layers-3"]
};
__iconData$17.node;
var Layers = createLucideIcon(__iconData$17);
// node_modules/lucide-react/dist/esm/icons/library.mjs
var __iconData$16 = {
	name: "library",
	size: 24,
	node: [
		["path", {
			d: "m16 6 4 14",
			key: "ji33uf"
		}],
		["path", {
			d: "M12 6v14",
			key: "1n7gus"
		}],
		["path", {
			d: "M8 8v12",
			key: "1gg7y9"
		}],
		["path", {
			d: "M4 4v16",
			key: "6qkkli"
		}]
	]
};
__iconData$16.node;
var Library = createLucideIcon(__iconData$16);
// node_modules/lucide-react/dist/esm/icons/list.mjs
var __iconData$15 = {
	name: "list",
	size: 24,
	node: [
		["path", {
			d: "M3 5h.01",
			key: "18ugdj"
		}],
		["path", {
			d: "M3 12h.01",
			key: "nlz23k"
		}],
		["path", {
			d: "M3 19h.01",
			key: "noohij"
		}],
		["path", {
			d: "M8 5h13",
			key: "1pao27"
		}],
		["path", {
			d: "M8 12h13",
			key: "1za7za"
		}],
		["path", {
			d: "M8 19h13",
			key: "m83p4d"
		}]
	]
};
__iconData$15.node;
var List = createLucideIcon(__iconData$15);
// node_modules/lucide-react/dist/esm/icons/lock.mjs
var __iconData$14 = {
	name: "lock",
	size: 24,
	node: [["rect", {
		width: "18",
		height: "11",
		x: "3",
		y: "11",
		rx: "2",
		ry: "2",
		key: "1w4ew1"
	}], ["path", {
		d: "M7 11V7a5 5 0 0 1 10 0v4",
		key: "fwvmzm"
	}]]
};
__iconData$14.node;
var Lock = createLucideIcon(__iconData$14);
// node_modules/lucide-react/dist/esm/icons/maximize-2.mjs
var __iconData$13 = {
	name: "maximize-2",
	size: 24,
	node: [
		["path", {
			d: "M15 3h6v6",
			key: "1q9fwt"
		}],
		["path", {
			d: "m21 3-7 7",
			key: "1l2asr"
		}],
		["path", {
			d: "m3 21 7-7",
			key: "tjx5ai"
		}],
		["path", {
			d: "M9 21H3v-6",
			key: "wtvkvv"
		}]
	]
};
__iconData$13.node;
var Maximize2 = createLucideIcon(__iconData$13);
// node_modules/lucide-react/dist/esm/icons/minimize-2.mjs
var __iconData$12 = {
	name: "minimize-2",
	size: 24,
	node: [
		["path", {
			d: "m14 10 7-7",
			key: "oa77jy"
		}],
		["path", {
			d: "M20 10h-6V4",
			key: "mjg0md"
		}],
		["path", {
			d: "m3 21 7-7",
			key: "tjx5ai"
		}],
		["path", {
			d: "M4 14h6v6",
			key: "rmj7iw"
		}]
	]
};
__iconData$12.node;
var Minimize2 = createLucideIcon(__iconData$12);
// node_modules/lucide-react/dist/esm/icons/minus.mjs
var __iconData$11 = {
	name: "minus",
	size: 24,
	node: [["path", {
		d: "M5 12h14",
		key: "1ays0h"
	}]]
};
__iconData$11.node;
var Minus = createLucideIcon(__iconData$11);
// node_modules/lucide-react/dist/esm/icons/moon.mjs
var __iconData$10 = {
	name: "moon",
	size: 24,
	node: [["path", {
		d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",
		key: "kfwtm"
	}]]
};
__iconData$10.node;
var Moon = createLucideIcon(__iconData$10);
// node_modules/lucide-react/dist/esm/icons/plus.mjs
var __iconData$9 = {
	name: "plus",
	size: 24,
	node: [["path", {
		d: "M5 12h14",
		key: "1ays0h"
	}], ["path", {
		d: "M12 5v14",
		key: "s699le"
	}]]
};
__iconData$9.node;
var Plus = createLucideIcon(__iconData$9);
// node_modules/lucide-react/dist/esm/icons/settings.mjs
var __iconData$8 = {
	name: "settings",
	size: 24,
	node: [["path", {
		d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
		key: "1i5ecw"
	}], ["circle", {
		cx: "12",
		cy: "12",
		r: "3",
		key: "1v7zrd"
	}]]
};
__iconData$8.node;
var Settings = createLucideIcon(__iconData$8);
// node_modules/lucide-react/dist/esm/icons/sparkles.mjs
var __iconData$7 = {
	name: "sparkles",
	size: 24,
	node: [
		["path", {
			d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
			key: "1s2grr"
		}],
		["path", {
			d: "M20 2v4",
			key: "1rf3ol"
		}],
		["path", {
			d: "M22 4h-4",
			key: "gwowj6"
		}],
		["circle", {
			cx: "4",
			cy: "20",
			r: "2",
			key: "6kqj1y"
		}]
	],
	aliases: ["stars"]
};
__iconData$7.node;
var Sparkles = createLucideIcon(__iconData$7);
// node_modules/lucide-react/dist/esm/icons/star.mjs
var __iconData$6 = {
	name: "star",
	size: 24,
	node: [["path", {
		d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z",
		key: "1ijqcx"
	}]]
};
__iconData$6.node;
var Star = createLucideIcon(__iconData$6);
// node_modules/lucide-react/dist/esm/icons/sun.mjs
var __iconData$5 = {
	name: "sun",
	size: 24,
	node: [
		["circle", {
			cx: "12",
			cy: "12",
			r: "4",
			key: "4exip2"
		}],
		["path", {
			d: "M12 2v2",
			key: "tus03m"
		}],
		["path", {
			d: "M12 20v2",
			key: "1lh1kg"
		}],
		["path", {
			d: "m4.93 4.93 1.41 1.41",
			key: "149t6j"
		}],
		["path", {
			d: "m17.66 17.66 1.41 1.41",
			key: "ptbguv"
		}],
		["path", {
			d: "M2 12h2",
			key: "1t8f8n"
		}],
		["path", {
			d: "M20 12h2",
			key: "1q8mjw"
		}],
		["path", {
			d: "m6.34 17.66-1.41 1.41",
			key: "1m8zz5"
		}],
		["path", {
			d: "m19.07 4.93-1.41 1.41",
			key: "1shlcs"
		}]
	]
};
__iconData$5.node;
var Sun = createLucideIcon(__iconData$5);
// node_modules/lucide-react/dist/esm/icons/trash.mjs
var __iconData$4 = {
	name: "trash",
	size: 24,
	node: [
		["path", {
			d: "M10 11v6",
			key: "nco0om"
		}],
		["path", {
			d: "M14 11v6",
			key: "outv1u"
		}],
		["path", {
			d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
			key: "miytrc"
		}],
		["path", {
			d: "M3 6h18",
			key: "d0wm0j"
		}],
		["path", {
			d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
			key: "e791ji"
		}]
	],
	aliases: ["trash-2"]
};
__iconData$4.node;
var Trash = createLucideIcon(__iconData$4);
// node_modules/lucide-react/dist/esm/icons/triangle-exclamation-point.mjs
var __iconData$3 = {
	name: "triangle-exclamation-point",
	size: 24,
	node: [
		["path", {
			d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
			key: "wmoenq"
		}],
		["path", {
			d: "M12 9v4",
			key: "juzpu7"
		}],
		["path", {
			d: "M12 17h.01",
			key: "p32p05"
		}]
	],
	aliases: ["alert-triangle", "triangle-alert"]
};
__iconData$3.node;
var TriangleExclamationPoint = createLucideIcon(__iconData$3);
// node_modules/lucide-react/dist/esm/icons/upload.mjs
var __iconData$2 = {
	name: "upload",
	size: 24,
	node: [
		["path", {
			d: "M12 3v12",
			key: "1x0j5s"
		}],
		["path", {
			d: "m17 8-5-5-5 5",
			key: "7q97r8"
		}],
		["path", {
			d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
			key: "ih7n3h"
		}]
	]
};
__iconData$2.node;
var Upload = createLucideIcon(__iconData$2);
// node_modules/lucide-react/dist/esm/icons/wrench.mjs
var __iconData$1 = {
	name: "wrench",
	size: 24,
	node: [["path", {
		d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z",
		key: "1ngwbx"
	}]]
};
__iconData$1.node;
var Wrench = createLucideIcon(__iconData$1);
// node_modules/lucide-react/dist/esm/icons/x.mjs
var __iconData = {
	name: "x",
	size: 24,
	node: [["path", {
		d: "M18 6 6 18",
		key: "1bl5f8"
	}], ["path", {
		d: "m6 6 12 12",
		key: "d8bk6v"
	}]]
};
__iconData.node;
var X = createLucideIcon(__iconData);
// src/theme/theme.ts
var import_client = /* @__PURE__ */ __toESM(require_client(), 1);
var SUPPORTED_LANGUAGES = [
	{
		code: "en",
		label: "English"
	},
	{
		code: "ar",
		label: "العربية"
	},
	{
		code: "es",
		label: "Español"
	},
	{
		code: "fr",
		label: "Français"
	},
	{
		code: "ja",
		label: "日本語"
	},
	{
		code: "pt",
		label: "Português (Brasil)"
	}
];
var DEFAULT_SETTINGS = {
	languageCode: null,
	themeFlavor: "colorful",
	trimPadding: true,
	ignoreChecksum: false,
	performancePreset: "mid",
	parallelism: 2,
	chdProfile: "fast",
	chdCodecs: "cdlz,cdzl,cdfl",
	chdNumProcessors: 0,
	chdHunkBytes: 19584,
	nszThreadCount: 0,
	nszChunkSizeMB: 4,
	nszParallel: true
};
var SETTINGS_STORAGE_KEY = "finalrom_settings_v3";
function loadSettings() {
	try {
		const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) ?? localStorage.getItem("finalrom_settings_v2");
		if (!raw) return DEFAULT_SETTINGS;
		const parsed = JSON.parse(raw);
		const validFlavor = parsed.themeFlavor === "black" || parsed.themeFlavor === "white" || parsed.themeFlavor === "colorful" ? parsed.themeFlavor : DEFAULT_SETTINGS.themeFlavor;
		return {
			...DEFAULT_SETTINGS,
			...parsed,
			themeFlavor: validFlavor,
			chdProfile: "fast",
			chdCodecs: "cdlz,cdzl,cdfl",
			chdHunkBytes: 19584
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}
function saveSettings(settings) {
	try {
		localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
	} catch {}
}
function resolveEffectiveTuning(settings) {
	const cores = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
	const chdCodecs = "cdlz,cdzl,cdfl";
	const chdHunkBytes = 19584;
	if (settings.performancePreset === "weak") return {
		parallelism: 1,
		chdCodecs,
		chdHunkBytes,
		chdNumProcessors: Math.max(1, Math.min(2, cores)),
		nszThreadCount: 2,
		nszChunkSizeMB: 2,
		nszParallel: false
	};
	if (settings.performancePreset === "mid") return {
		parallelism: Math.max(1, Math.min(4, Math.floor(cores / 2))),
		chdCodecs,
		chdHunkBytes,
		chdNumProcessors: 0,
		nszThreadCount: 0,
		nszChunkSizeMB: 4,
		nszParallel: true
	};
	if (settings.performancePreset === "high") return {
		parallelism: Math.max(2, Math.min(8, cores)),
		chdCodecs,
		chdHunkBytes,
		chdNumProcessors: 0,
		nszThreadCount: cores,
		nszChunkSizeMB: 8,
		nszParallel: true
	};
	return {
		parallelism: settings.parallelism,
		chdCodecs,
		chdHunkBytes,
		chdNumProcessors: settings.chdNumProcessors,
		nszThreadCount: settings.nszThreadCount,
		nszChunkSizeMB: settings.nszChunkSizeMB,
		nszParallel: settings.nszParallel
	};
}
function applyThemeToDocument(settings) {
	const flavor = settings.themeFlavor || "colorful";
	const root = document.documentElement;
	root.setAttribute("data-theme", flavor);
	root.classList.toggle("dark", flavor !== "white");
	if (flavor === "black") {
		root.style.setProperty("--accent-rgb", "96, 165, 250");
		root.style.setProperty("--md-primary", "#60a5fa");
		root.style.setProperty("--md-on-primary", "#061124");
		root.style.setProperty("--md-primary-container", "rgba(96, 165, 250, 0.22)");
		root.style.setProperty("--md-on-primary-container", "#dbeafe");
		root.style.setProperty("--md-secondary-container", "rgba(255, 255, 255, 0.14)");
		root.style.setProperty("--md-on-secondary-container", "#f5f7fc");
		root.style.setProperty("--md-surface", "#040508");
		root.style.setProperty("--md-surface-container-low", "rgba(18, 20, 27, 0.62)");
		root.style.setProperty("--md-surface-container", "rgba(24, 27, 36, 0.70)");
		root.style.setProperty("--md-surface-container-high", "rgba(33, 37, 48, 0.78)");
		root.style.setProperty("--md-surface-container-highest", "rgba(44, 49, 63, 0.85)");
		root.style.setProperty("--glass-bg", "rgba(16, 18, 25, 0.60)");
		root.style.setProperty("--glass-bg-elevated", "rgba(28, 32, 43, 0.78)");
		root.style.setProperty("--glass-border", "rgba(255, 255, 255, 0.15)");
		root.style.setProperty("--glass-specular", "rgba(255, 255, 255, 0.25)");
		root.style.setProperty("--glass-shadow", "0 18px 44px -14px rgba(0, 0, 0, 0.82)");
		root.style.setProperty("--md-on-surface", "#f4f6fb");
		root.style.setProperty("--md-on-surface-variant", "#a4adc2");
		root.style.setProperty("--md-outline", "rgba(255, 255, 255, 0.22)");
		root.style.setProperty("--md-outline-variant", "rgba(255, 255, 255, 0.11)");
		root.style.setProperty("--md-error", "#ff6b6b");
		root.style.setProperty("--md-on-error", "#220202");
		root.style.setProperty("--md-success", "#4ade80");
		root.style.setProperty("--md-on-success", "#021e0c");
		root.style.setProperty("--md-warning", "#fbbf24");
		root.style.setProperty("--md-on-warning", "#1f1500");
	} else if (flavor === "white") {
		root.style.setProperty("--accent-rgb", "10, 132, 255");
		root.style.setProperty("--md-primary", "#0a84ff");
		root.style.setProperty("--md-on-primary", "#ffffff");
		root.style.setProperty("--md-primary-container", "rgba(10, 132, 255, 0.14)");
		root.style.setProperty("--md-on-primary-container", "#003875");
		root.style.setProperty("--md-secondary-container", "rgba(255, 255, 255, 0.88)");
		root.style.setProperty("--md-on-secondary-container", "#0d1321");
		root.style.setProperty("--md-surface", "#eef2f9");
		root.style.setProperty("--md-surface-container-low", "rgba(255, 255, 255, 0.65)");
		root.style.setProperty("--md-surface-container", "rgba(255, 255, 255, 0.76)");
		root.style.setProperty("--md-surface-container-high", "rgba(255, 255, 255, 0.88)");
		root.style.setProperty("--md-surface-container-highest", "rgba(241, 245, 251, 0.94)");
		root.style.setProperty("--glass-bg", "rgba(255, 255, 255, 0.62)");
		root.style.setProperty("--glass-bg-elevated", "rgba(255, 255, 255, 0.86)");
		root.style.setProperty("--glass-border", "rgba(255, 255, 255, 0.85)");
		root.style.setProperty("--glass-specular", "rgba(255, 255, 255, 0.98)");
		root.style.setProperty("--glass-shadow", "0 16px 40px -14px rgba(15, 27, 60, 0.16)");
		root.style.setProperty("--md-on-surface", "#0e1320");
		root.style.setProperty("--md-on-surface-variant", "#4e5970");
		root.style.setProperty("--md-outline", "rgba(15, 23, 42, 0.16)");
		root.style.setProperty("--md-outline-variant", "rgba(15, 23, 42, 0.08)");
		root.style.setProperty("--md-error", "#d92d20");
		root.style.setProperty("--md-on-error", "#ffffff");
		root.style.setProperty("--md-success", "#15803d");
		root.style.setProperty("--md-on-success", "#ffffff");
		root.style.setProperty("--md-warning", "#d97706");
		root.style.setProperty("--md-on-warning", "#ffffff");
	} else {
		root.style.setProperty("--accent-rgb", "56, 189, 248");
		root.style.setProperty("--md-primary", "#38bdf8");
		root.style.setProperty("--md-on-primary", "#061527");
		root.style.setProperty("--md-primary-container", "rgba(56, 189, 248, 0.24)");
		root.style.setProperty("--md-on-primary-container", "#ffffff");
		root.style.setProperty("--md-secondary-container", "rgba(255, 255, 255, 0.22)");
		root.style.setProperty("--md-on-secondary-container", "#ffffff");
		root.style.setProperty("--md-surface", "#0d1026");
		root.style.setProperty("--md-surface-container-low", "rgba(26, 30, 62, 0.44)");
		root.style.setProperty("--md-surface-container", "rgba(32, 37, 74, 0.52)");
		root.style.setProperty("--md-surface-container-high", "rgba(42, 48, 92, 0.64)");
		root.style.setProperty("--md-surface-container-highest", "rgba(54, 61, 112, 0.74)");
		root.style.setProperty("--glass-bg", "rgba(20, 24, 52, 0.46)");
		root.style.setProperty("--glass-bg-elevated", "rgba(34, 40, 82, 0.66)");
		root.style.setProperty("--glass-border", "rgba(255, 255, 255, 0.24)");
		root.style.setProperty("--glass-specular", "rgba(255, 255, 255, 0.44)");
		root.style.setProperty("--glass-shadow", "0 20px 50px -12px rgba(7, 8, 28, 0.68)");
		root.style.setProperty("--md-on-surface", "#f8faff");
		root.style.setProperty("--md-on-surface-variant", "#cad4f5");
		root.style.setProperty("--md-outline", "rgba(255, 255, 255, 0.28)");
		root.style.setProperty("--md-outline-variant", "rgba(255, 255, 255, 0.16)");
		root.style.setProperty("--md-error", "#ff7b89");
		root.style.setProperty("--md-on-error", "#2a0207");
		root.style.setProperty("--md-success", "#4ade80");
		root.style.setProperty("--md-on-success", "#02200e");
		root.style.setProperty("--md-warning", "#fbbf24");
		root.style.setProperty("--md-on-warning", "#211400");
	}
	return flavor;
}
// src/i18n/translations.ts
var EN = {
	appTitle: "Final ROM",
	tabSingleFile: "Single File",
	tabThreeDs: "3DS",
	tabBatchMode: "Batch Mode",
	tabPatcher: "Patcher",
	btnDecrypt: "Decrypt",
	btnEncrypt: "Encrypt",
	btnCancel: "Cancel",
	btnClearQueue: "Clear",
	btnBrowse: "Browse",
	btnBrowseFolder: "Folder",
	settingsTitle: "Settings",
	trimPadding: "Trim trailing padding (Decrypt)",
	trimPaddingDesc: "Removes empty 0xFF padding from the end of the file, saving space.",
	themeMode: "Theme",
	themeBlack: "Black",
	themeWhite: "White",
	themeColorful: "Colorful",
	language: "Language",
	languageSystem: "System Default",
	statusIdle: "Idle",
	statusDone: "Done",
	statusError: "Error",
	trimMessage: "Trimmed {saved} bytes of padding",
	batchSummary: "{success} succeeded, {failed} failed (in {time}s)",
	errNoFileSelected: "No file selected",
	queueFileProgress: "File {current} of {total}",
	queueDoneSummary: "{ok} of {total} done",
	queueFailuresSummary: "{failed} of {total} failed",
	dragDropHintSingle: "Drop .3ds or .cia ROM file here",
	dragDropHintBatch: "Drop .3ds or .cia ROM files here",
	dragDropHintRom: "Drop ROM file here",
	dragDropHintPatch: "Drop patch file here",
	dragDropOnly3ds: "Only .3ds and .cia files are supported",
	dragDropSubtext: "Release mouse to drop",
	romFile: "Base ROM File",
	patchFile: "Patch File (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .jmp, .xdelta)",
	btnBrowseRom: "Browse ROM",
	btnBrowsePatch: "Browse Patch",
	btnPatch: "Apply Patch",
	errNoPatchSelected: "No patch selected",
	statusPatching: "Applying patch...",
	ignoreChecksum: "Ignore checksum",
	ignoreChecksumSubtitle: "Skip ROM and patch verification",
	errUnsupportedPatch: "Unsupported patch format",
	patchReportFormat: "Format: {format}",
	patchReportNoChecksums: "This format has no embedded checksums to verify.",
	checkOutcomePassed: "Passed",
	checkOutcomeSkipped: "Skipped",
	tabChd: "CHD",
	tabSwitch: "Switch",
	chdCreate: "Create CHD",
	chdExtract: "Extract CHD",
	btnCreate: "Create",
	btnExtract: "Extract",
	btnMerge: "Merge",
	btnUnmerge: "Unmerge",
	btnCompress: "Compress",
	btnDecompress: "Decompress",
	chdCreateHint: "Drop .iso, .bin, .cue or .gdi file here",
	chdExtractHint: "Drop .chd file here",
	chdDiscType: "Disc type",
	chdDiscTypeCd: "CD",
	chdDiscTypeDvd: "DVD",
	chdBinNeedsCue: "Add the .bin track files or their .cue sheet.",
	switchMergeTab: "Merge",
	switchToFolderTab: "To Folder",
	switchFromFolderTab: "Folder → NSP",
	switchSplitTab: "Split",
	switchCompressTab: "Compress",
	switchDecompressTab: "Decompress",
	switchMergeHint: "Drop base and update .nsp / .xci files here",
	switchToFolderHint: "Drop Base .nsp/.xci (and optional Update .nsp) to generate ExeFS + RomFS",
	switchFromFolderHint: "Drop the game folder (ExeFS + RomFS or NCAs) to pack back into .nsp",
	switchUnmergeHint: "Drop a merged .nsp file here",
	switchCompressHint: "Drop .nsp / .xci file here",
	switchDecompressHint: "Drop .nsz / .xcz file here",
	switchEmptyToFolder: "Add your Base .nsp/.xci and optionally an Update .nsp to extract ExeFS + RomFS folders with the update already applied.",
	switchEmptyFromFolder: "Select or drop the folder containing ExeFS + RomFS (or NCAs) to convert back to .nsp.",
	switchBtnToFolder: "Extract ExeFS + RomFS",
	switchBtnFromFolder: "Pack back to .NSP",
	switchStatusUnpacking: "Decrypting & extracting ExeFS + RomFS…",
	switchStatusPacking: "Building NCA & packing back to .NSP…",
	switchKeysRequired: "prod.keys is required for this operation",
	switchKeysOptionalPack: "prod.keys (optional — signs NCA3 headers when loaded)",
	keysFile: "prod.keys File",
	btnBrowseKeys: "Browse Keys",
	compressionLevel: "Compression Level",
	statusCompressing: "Compressing...",
	statusExtracting: "Extracting...",
	statusMerging: "Merging...",
	statusUnmerging: "Unmerging...",
	statusDecompressing: "Decompressing...",
	patchCompatibilityChecking: "Verifying ROM compatibility...",
	patchCompatibilityCompatible: "Patch is compatible with the selected ROM",
	patchCompatibilityIncompatible: "Warning: ROM checksum does not match. This patch may be incompatible.",
	patchCompatibilityUnverifiable: "This patch format does not support pre-verification",
	savedToFile: "Saved: {name}",
	alreadyDecryptedMessage: "Already decrypted — no new file created",
	clearCache: "Clear cache",
	clearCacheSubtitle: "Remove stored keys and temporary state",
	cacheCleared: "Cache cleared",
	btnSave: "Save",
	statusCancelling: "Cancelling…",
	errInvalidFileType: "Invalid file type for the selected action",
	keysRequired3ds: "3dskeys.txt is required for this operation",
	keysOptionalConvert: "3dskeys.txt (required for encrypted ROMs; optional for decrypted .3ds ↔ .cia)",
	btnConvertToCia: "Convert → .CIA",
	btnConvertTo3ds: "Convert → .3DS",
	tabXbox: "Xbox",
	btnRemove: "Remove",
	btnClose: "Close",
	sizeChange: "{before} → {after} ({percent})",
	etaRemaining: "About {time} left",
	etaSecondsLeft: "{seconds}s remaining",
	doneInSeconds: "Done in {seconds}s",
	batchOverallTitle: "Overall Batch Progress",
	overallProgress: "Overall Progress: {percent}%",
	chdDiscTypeAuto: "Automatic",
	chdDiscTypeXbox: "Xbox DVD",
	chdEmptyCreate: "Drag an .iso, .bin or .cue here, or tap \"Browse\".",
	chdEmptyExtract: "Drag a .chd here, or tap \"Browse\".",
	chdErrLibUnavailable: "CHD engine ready.",
	chdStatusCreating: "Compressing CHD (Profile 2)…",
	chdStatusExtracting: "Extracting CHD…",
	chdSavedNative: "Saved to {path}",
	chdCueMissingBin: "Also add the companion .bin file(s) referenced by the .cue sheet.",
	androidStorageTitle: "Device storage access",
	androidStorageDesc: "Grants direct access to Downloads and ROM folders on Android 11–16.",
	androidStorageBanner: "Allow full storage access to browse internal ROM folders directly",
	androidStorageGrantBtn: "Allow storage",
	androidStorageGranted: "Full access granted",
	chdThreadsTitle: "CPU threads",
	chdThreadsAll: "All available cores",
	chdThreadsCount: "{count} thread(s)",
	xboxModeUnpack: "XISO → Folder",
	xboxModePack: "Folder → XISO",
	xboxModeUnpackDesc: "Extracts all game files (default.xbe, media…) from an XISO into folder format (.zip).",
	xboxModePackDesc: "Builds an XISO (.iso) directly from a game folder.",
	xboxAddFolder: "Add folder",
	xboxEmptyImages: "Drag an Xbox .iso / .xiso here, or tap \"Browse\".",
	xboxEmptyFolders: "Drag the game folder here, or tap \"Add folder\".",
	xboxHintImages: "Drop an Xbox .iso / .xiso here",
	xboxHintFolder: "Drop the game folder here",
	xboxNeedFolder: "Pick a folder, not a file.",
	xboxBtnUnpack: "Extract to Folder",
	xboxBtnPack: "Build XISO",
	xboxStatusUnpacking: "Extracting to folder…",
	xboxStatusPacking: "Building XISO…",
	xboxKindDump: "Full disc dump",
	xboxFilesSummary: "{files} files · {size}",
	xboxNotXboxImage: "This is not an Original Xbox disc image.",
	xboxViewContents: "View files",
	xboxContentsSummary: "{files} files in {dirs} folders · {size}",
	xboxInvalidSelection: "\"{name}\" is not an Original Xbox disc image.",
	settingsGroupAppearance: "Appearance & Language",
	settingsGroupPerformance: "Performance",
	settingsGroup3ds: "3DS Options",
	settingsGroupPatcher: "Patcher Options",
	settingsGroupChd: "CHD Options",
	settingsGroupSwitch: "Switch Options",
	settingsGroupSystem: "System & About",
	performancePresetTitle: "Performance preset",
	performanceCustomNote: "Using the individual values set below.",
	performanceAutoNote: "Tuned automatically per ROM — the manual values below are ignored.",
	presetWeak: "Weak device",
	presetMid: "Balanced",
	presetHigh: "High performance",
	presetCustom: "Custom",
	presetWeakDesc: "Low RAM/CPU use for entry-level phones; caps parallelism.",
	presetMidDesc: "Sensible balance of speed and resource use for most devices.",
	presetHighDesc: "Uses all CPU cores for fastest conversions on desktops/strong phones.",
	presetCustomDesc: "Use the individual values set below.",
	settingsAll: "All",
	settingsAuto: "Auto",
	settingsDefault: "Default",
	parallelism: "Parallelism",
	parallelismDesc: "Files processed at once",
	creditsTitle: "Credits & Acknowledgments",
	creditsSubtitle: "View open source licenses",
	versionLabel: "Version {version}",
	creditMame: "For the chdman utility used in CHD creation and extraction.",
	creditUniPatcher: "The ROM patcher module (IPS, UPS, BPS, APS, PPF, EBP, DPS, xdelta dispatch, checksums) is ported from UniPatcher.",
	creditNsz: "For the NSZ Python implementation used to design the Switch NSZ compressor.",
	creditXdelta: "For the xdelta delta compression format and reference implementation.",
	creditZstd: "For the Zstandard compression library used to compress NSZ archives.",
	creditB3ds: "For the b3DSDecrypt/Encrypt scripts upon which the 3DS decryption and encryption logic is based.",
	creditXdvdfs: "For the XDVDFS (Original Xbox disc image) format and packing conventions that the Xbox tab follows.",
	switchInspectTitle: "Inspect container",
	switchNativeRequired: "NSZ/XCZ Zstandard recompression and single-NCA splitting require the native desktop or Android build. ExeFS+RomFS extraction (with update), Folder → NSP, Merging, and inspection run directly in your browser.",
	btnDownload: "Download"
};
var MAPS = {
	en: EN,
	pt: {
		...EN,
		tabSingleFile: "Arquivo único",
		tabThreeDs: "3DS",
		tabBatchMode: "Em lote",
		tabPatcher: "Patches",
		btnDecrypt: "Descriptografar",
		btnEncrypt: "Criptografar",
		btnCancel: "Cancelar",
		btnClearQueue: "Limpar",
		btnBrowse: "Adicionar arquivos",
		btnBrowseFolder: "Pasta",
		settingsTitle: "Configurações",
		trimPadding: "Remover preenchimento final (ao descriptografar)",
		trimPaddingDesc: "Remove o preenchimento vazio (0xFF) do final do arquivo e economiza espaço.",
		themeMode: "Tema",
		themeBlack: "Preto",
		themeWhite: "Branco",
		themeColorful: "Colorido",
		language: "Idioma",
		languageSystem: "Padrão do sistema",
		statusIdle: "Aguardando",
		statusDone: "Concluído",
		statusError: "Erro",
		trimMessage: "Removidos {saved} bytes de preenchimento",
		batchSummary: "{success} com sucesso, {failed} com falha (em {time}s)",
		errNoFileSelected: "Nenhum arquivo selecionado",
		queueFileProgress: "Arquivo {current} de {total}",
		queueDoneSummary: "{ok} de {total} concluídos",
		queueFailuresSummary: "{failed} de {total} falharam",
		dragDropHintSingle: "Solte aqui o arquivo .3ds ou .cia",
		dragDropHintBatch: "Solte aqui os arquivos .3ds ou .cia",
		dragDropHintRom: "Solte aqui o arquivo ROM",
		dragDropHintPatch: "Solte aqui o arquivo de patch",
		dragDropOnly3ds: "Apenas arquivos .3ds e .cia são aceitos",
		dragDropSubtext: "Solte o botão do mouse para enviar",
		romFile: "ROM base",
		patchFile: "Arquivo de patch (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .jmp, .xdelta)",
		btnBrowseRom: "Escolher ROM",
		btnBrowsePatch: "Escolher patch",
		btnPatch: "Aplicar patch",
		errNoPatchSelected: "Nenhum patch selecionado",
		statusPatching: "Aplicando patch...",
		ignoreChecksum: "Ignorar checksum",
		ignoreChecksumSubtitle: "Pula a verificação da ROM e do patch",
		errUnsupportedPatch: "Formato de patch não suportado",
		patchReportFormat: "Formato: {format}",
		patchReportNoChecksums: "Este formato não tem checksums embutidos para verificar.",
		checkOutcomePassed: "Aprovado",
		checkOutcomeSkipped: "Ignorado",
		tabChd: "CHD",
		tabSwitch: "Switch",
		chdCreate: "Criar CHD",
		chdExtract: "Extrair CHD",
		btnCreate: "Criar",
		btnExtract: "Extrair",
		btnMerge: "Mesclar",
		btnUnmerge: "Separar",
		btnCompress: "Comprimir",
		btnDecompress: "Descomprimir",
		chdCreateHint: "Solte aqui um arquivo .iso, .bin, .cue ou .gdi",
		chdExtractHint: "Solte aqui um arquivo .chd",
		chdDiscType: "Tipo de disco",
		chdDiscTypeCd: "CD",
		chdDiscTypeDvd: "DVD",
		chdBinNeedsCue: "Adicione o arquivo .bin ou o conjunto .cue + .bin.",
		switchMergeTab: "Mesclar",
		switchToFolderTab: "Para Pasta",
		switchFromFolderTab: "Pasta → NSP",
		switchSplitTab: "Separar",
		switchCompressTab: "Comprimir",
		switchDecompressTab: "Descomprimir",
		switchMergeHint: "Solte aqui os arquivos .nsp / .xci do jogo base e das atualizações",
		switchToFolderHint: "Solte o jogo base (.nsp/.xci) e, se quiser, o Update (.nsp) para gerar ExeFS + RomFS",
		switchFromFolderHint: "Solte aqui a pasta com ExeFS + RomFS (ou NCAs) para voltar para .nsp",
		switchUnmergeHint: "Solte aqui um arquivo .nsp mesclado",
		switchCompressHint: "Solte aqui um arquivo .nsp / .xci",
		switchDecompressHint: "Solte aqui um arquivo .nsz / .xcz",
		switchEmptyToFolder: "Adicione o .nsp/.xci base (e opcionalmente o Update .nsp junto) para gerar as pastas ExeFS e RomFS já atualizadas.",
		switchEmptyFromFolder: "Selecione ou arraste a pasta com ExeFS e RomFS (ou NCAs) para voltar ao formato .nsp.",
		switchBtnToFolder: "Gerar ExeFS + RomFS",
		switchBtnFromFolder: "Voltar para .NSP",
		switchStatusUnpacking: "Descriptografando e gerando ExeFS + RomFS…",
		switchStatusPacking: "Empacotando de volta para .NSP…",
		switchKeysRequired: "O arquivo prod.keys é necessário para esta operação",
		switchKeysOptionalPack: "prod.keys (opcional — assina o cabeçalho do NSP se carregado)",
		keysFile: "Arquivo prod.keys",
		btnBrowseKeys: "Escolher chaves",
		compressionLevel: "Nível de compressão",
		statusCompressing: "Comprimindo...",
		statusExtracting: "Extraindo...",
		statusMerging: "Mesclando...",
		statusUnmerging: "Separando...",
		statusDecompressing: "Descomprimindo...",
		patchCompatibilityChecking: "Verificando a compatibilidade da ROM...",
		patchCompatibilityCompatible: "O patch é compatível com a ROM selecionada",
		patchCompatibilityIncompatible: "Aviso: o checksum da ROM não confere. Este patch pode ser incompatível.",
		patchCompatibilityUnverifiable: "Este formato de patch não permite verificação prévia",
		savedToFile: "Salvo: {name}",
		alreadyDecryptedMessage: "Já descriptografado — nenhum arquivo novo foi criado",
		clearCache: "Limpar cache",
		clearCacheSubtitle: "Remove chaves armazenadas e estado temporário",
		cacheCleared: "Cache limpo",
		btnSave: "Salvar",
		statusCancelling: "Cancelando…",
		errInvalidFileType: "Tipo de arquivo inválido para a ação escolhida",
		keysRequired3ds: "O arquivo 3dskeys.txt é necessário para esta operação",
		keysOptionalConvert: "3dskeys.txt (necessário para ROMs criptografadas; opcional para .3ds ↔ .cia descriptografado)",
		btnConvertToCia: "Converter → .CIA",
		btnConvertTo3ds: "Converter → .3DS",
		tabXbox: "Xbox",
		btnRemove: "Remover",
		btnClose: "Fechar",
		sizeChange: "{before} → {after} ({percent})",
		etaRemaining: "Faltam cerca de {time}",
		etaSecondsLeft: "faltam {seconds}s",
		doneInSeconds: "Concluído em {seconds}s",
		batchOverallTitle: "Progresso geral do lote",
		overallProgress: "Progresso geral: {percent}%",
		chdDiscTypeAuto: "Automático",
		chdDiscTypeXbox: "DVD de Xbox",
		chdEmptyCreate: "Arraste um .iso, .bin ou .cue até aqui ou toque em \"Adicionar arquivos\".",
		chdEmptyExtract: "Arraste um .chd até aqui ou toque em \"Adicionar arquivos\".",
		chdErrLibUnavailable: "Motor CHD pronto.",
		chdStatusCreating: "Comprimindo CHD (Perfil 2)…",
		chdStatusExtracting: "Extraindo CHD…",
		chdSavedNative: "Salvo em {path}",
		chdCueMissingBin: "Adicione também o(s) arquivo(s) .bin listado(s) no .cue.",
		androidStorageTitle: "Acesso à memória do celular",
		androidStorageDesc: "Libera acesso direto às pastas de Downloads e ROMs no Android 11–16.",
		androidStorageBanner: "Permita o acesso completo à memória para selecionar suas ROMs sem bloqueios",
		androidStorageGrantBtn: "Permitir acesso",
		androidStorageGranted: "Acesso completo liberado",
		chdThreadsTitle: "Threads da CPU",
		chdThreadsAll: "Todos os núcleos disponíveis",
		chdThreadsCount: "{count} thread(s)",
		xboxModeUnpack: "XISO → Pasta",
		xboxModePack: "Pasta → XISO",
		xboxModeUnpackDesc: "Extrai todos os arquivos do jogo (default.xbe, mídia…) de uma XISO para formato de pasta (.zip).",
		xboxModePackDesc: "Cria uma imagem XISO (.iso) diretamente a partir de uma pasta com os arquivos do jogo.",
		xboxAddFolder: "Adicionar pasta",
		xboxEmptyImages: "Arraste uma .iso / .xiso de Xbox até aqui ou toque em \"Adicionar arquivos\".",
		xboxEmptyFolders: "Arraste a pasta do jogo até aqui ou toque em \"Adicionar pasta\".",
		xboxHintImages: "Solte aqui uma .iso / .xiso de Xbox",
		xboxHintFolder: "Solte aqui a pasta do jogo",
		xboxNeedFolder: "Escolha uma pasta, não um arquivo.",
		xboxBtnUnpack: "Extrair para Pasta",
		xboxBtnPack: "Criar XISO",
		xboxStatusUnpacking: "Extraindo para pasta…",
		xboxStatusPacking: "Montando a XISO…",
		xboxKindDump: "Dump completo do disco",
		xboxFilesSummary: "{files} arquivos · {size}",
		xboxNotXboxImage: "Este arquivo não é uma imagem de disco do Xbox original.",
		xboxViewContents: "Ver arquivos",
		xboxContentsSummary: "{files} arquivos em {dirs} pastas · {size}",
		xboxInvalidSelection: "\"{name}\" não é uma imagem de disco do Xbox original.",
		settingsGroupAppearance: "Aparência e idioma",
		settingsGroupPerformance: "Desempenho",
		settingsGroup3ds: "Opções do 3DS",
		settingsGroupPatcher: "Opções de patches",
		settingsGroupChd: "Opções de CHD",
		settingsGroupSwitch: "Opções do Switch",
		settingsGroupSystem: "Sistema e sobre",
		performancePresetTitle: "Nível de desempenho",
		performanceCustomNote: "Usando os valores individuais definidos abaixo.",
		performanceAutoNote: "Ajustado automaticamente por ROM — os valores manuais abaixo são ignorados.",
		presetWeak: "Dispositivo fraco",
		presetMid: "Equilibrado",
		presetHigh: "Alto desempenho",
		presetCustom: "Personalizado",
		presetWeakDesc: "Uso baixo de RAM/CPU para celulares básicos; limita o paralelismo.",
		presetMidDesc: "Equilíbrio entre velocidade e uso de recursos, ideal para a maioria dos aparelhos.",
		presetHighDesc: "Usa todos os núcleos da CPU para converter o mais rápido possível em computadores e celulares potentes.",
		presetCustomDesc: "Usa os valores individuais definidos abaixo.",
		settingsAll: "Todos",
		settingsAuto: "Auto",
		settingsDefault: "Padrão",
		parallelism: "Paralelismo",
		parallelismDesc: "Arquivos processados ao mesmo tempo",
		creditsTitle: "Créditos e agradecimentos",
		creditsSubtitle: "Ver licenças de código aberto",
		versionLabel: "Versão {version}",
		creditMame: "Pelo utilitário chdman usado para criar e extrair CHD.",
		creditUniPatcher: "O módulo de patches de ROM (IPS, UPS, BPS, APS, PPF, EBP, DPS, despacho de xdelta, checksums) foi portado do UniPatcher.",
		creditNsz: "Pela implementação em Python do NSZ, usada como base do compressor NSZ do Switch.",
		creditXdelta: "Pelo formato de compressão delta xdelta e sua implementação de referência.",
		creditZstd: "Pela biblioteca de compressão Zstandard usada para comprimir arquivos NSZ.",
		creditB3ds: "Pelos scripts b3DSDecrypt/Encrypt, nos quais se baseia a lógica de descriptografia e criptografia do 3DS.",
		creditXdvdfs: "Pelo formato XDVDFS (imagens de disco do Xbox original) e pelas convenções de empacotamento que a aba Xbox segue.",
		switchInspectTitle: "Inspecionar conteúdo",
		switchNativeRequired: "A recompressão NSZ/XCZ e a separação de NCAs exigem o app nativo (desktop ou Android). A extração ExeFS+RomFS (com atualização), Pasta → NSP, mesclagem e inspeção funcionam diretamente no navegador.",
		btnDownload: "Baixar"
	},
	es: {
		tabSingleFile: "Archivo único",
		tabThreeDs: "3DS",
		tabBatchMode: "Modo por lotes",
		tabPatcher: "Parcheador",
		btnDecrypt: "Descifrar",
		btnEncrypt: "Cifrar",
		btnCancel: "Cancelar",
		btnClearQueue: "Limpiar",
		btnBrowse: "Examinar",
		btnBrowseFolder: "Carpeta",
		settingsTitle: "Ajustes",
		trimPadding: "Recortar relleno final (Descifrar)",
		trimPaddingDesc: "Elimina el relleno 0xFF vacío del final del archivo para ahorrar espacio.",
		themeMode: "Tema",
		themeBlack: "Negro",
		themeWhite: "Blanco",
		themeColorful: "Colorido",
		language: "Idioma",
		languageSystem: "Predeterminado del sistema",
		switchToFolderTab: "A Carpeta",
		switchFromFolderTab: "Carpeta → NSP",
		switchBtnToFolder: "Extraer ExeFS + RomFS",
		switchBtnFromFolder: "Empaquetar .NSP",
		btnConvertToCia: "Convertir → .CIA",
		btnConvertTo3ds: "Convertir → .3DS",
		btnDownload: "Descargar"
	},
	fr: {
		tabSingleFile: "Fichier unique",
		tabThreeDs: "3DS",
		tabBatchMode: "Mode par lots",
		tabPatcher: "Patcheur",
		btnDecrypt: "Déchiffrer",
		btnEncrypt: "Chiffrer",
		btnCancel: "Annuler",
		btnClearQueue: "Effacer",
		btnBrowse: "Parcourir",
		btnBrowseFolder: "Dossier",
		settingsTitle: "Paramètres",
		themeMode: "Thème",
		themeBlack: "Noir",
		themeWhite: "Blanc",
		themeColorful: "Coloré",
		language: "Langue",
		languageSystem: "Paramètre du système",
		switchToFolderTab: "En Dossier",
		switchFromFolderTab: "Dossier → NSP",
		btnConvertToCia: "Convertir → .CIA",
		btnConvertTo3ds: "Convertir → .3DS",
		btnDownload: "Télécharger"
	},
	ja: {
		tabSingleFile: "単一ファイル",
		tabThreeDs: "3DS",
		tabBatchMode: "バッチモード",
		tabPatcher: "パッチャー",
		btnDecrypt: "復号",
		btnEncrypt: "暗号化",
		btnCancel: "キャンセル",
		btnClearQueue: "クリア",
		btnBrowse: "参照",
		btnBrowseFolder: "フォルダ",
		settingsTitle: "設定",
		themeMode: "テーマ",
		themeBlack: "ブラック",
		themeWhite: "ホワイト",
		themeColorful: "カラフル",
		language: "言語",
		languageSystem: "システム既定",
		switchToFolderTab: "フォルダへ",
		switchFromFolderTab: "フォルダ → NSP",
		btnConvertToCia: ".CIA に変換",
		btnConvertTo3ds: ".3DS に変換",
		btnDownload: "ダウンロード"
	},
	ar: {
		tabSingleFile: "ملف واحد",
		tabThreeDs: "3DS",
		tabBatchMode: "وضع الدُفعات",
		tabPatcher: "الترقيع",
		btnDecrypt: "فك التشفير",
		btnEncrypt: "تشفير",
		btnCancel: "إلغاء",
		btnClearQueue: "مسح",
		btnBrowse: "استعراض",
		btnBrowseFolder: "مجلد",
		settingsTitle: "الإعدادات",
		themeMode: "المظهر",
		themeBlack: "أسود",
		themeWhite: "أبيض",
		themeColorful: "ملون",
		language: "اللغة",
		languageSystem: "افتراضي النظام",
		btnDownload: "تنزيل"
	}
};
function resolveLocale(languageCode) {
	if (languageCode && MAPS[languageCode]) return languageCode;
	if (typeof navigator !== "undefined" && navigator.language) {
		const base = navigator.language.split("-")[0].toLowerCase();
		if (MAPS[base]) return base;
	}
	return "en";
}
function translate(locale, key, params) {
	let str = (MAPS[locale] ?? EN)[key] ?? EN[key] ?? key;
	if (params) for (const [k, v] of Object.entries(params)) str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
	return str;
}
// src/utils/androidNative.ts
var pendingPicks = /* @__PURE__ */ new Map();
var pendingJobs = /* @__PURE__ */ new Map();
var permissionListeners = /* @__PURE__ */ new Set();
function ensureGlobalHooks() {
	if (typeof window === "undefined") return;
	if (!window.__finalRomFilesPicked) window.__finalRomFilesPicked = (cbId, files) => {
		const resolve = pendingPicks.get(cbId);
		if (resolve) {
			pendingPicks.delete(cbId);
			resolve(Array.isArray(files) ? files : []);
		}
	};
	if (!window.__finalRomJobProgress) window.__finalRomJobProgress = (jobId, fraction, message) => {
		pendingJobs.get(jobId)?.onProgress?.(fraction, message);
	};
	if (!window.__finalRomJobDone) window.__finalRomJobDone = (jobId, ok, savedPath, outputName, extra) => {
		const cb = pendingJobs.get(jobId);
		if (!cb) return;
		pendingJobs.delete(jobId);
		if (ok) cb.resolve({
			alreadyDecrypted: Boolean(extra?.alreadyDecrypted),
			savedPath: savedPath || "",
			outputName: outputName || ""
		});
		else if (extra?.cancelled) {
			const err = /* @__PURE__ */ new Error("Cancelled");
			err.name = "AbortError";
			cb.reject(err);
		} else cb.reject(new Error(extra?.error || "Native Android operation failed"));
	};
	if (!window.__finalRomStoragePermissionChanged) window.__finalRomStoragePermissionChanged = (granted) => {
		for (const listener of permissionListeners) listener(Boolean(granted));
	};
}
function isNativeAndroid() {
	if (typeof window === "undefined") return false;
	try {
		return Boolean(window.FinalRomAndroid?.isNativeAndroid?.());
	} catch {
		return Boolean(window.FinalRomAndroid);
	}
}
function getSaveServerInfo() {
	if (typeof window === "undefined") return null;
	const raw = window.FinalRomAndroid?.getSaveServerInfo?.();
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		return parsed?.url && parsed?.token ? parsed : null;
	} catch {
		return null;
	}
}
function hasAllFilesAccess() {
	if (!isNativeAndroid()) return true;
	try {
		return Boolean(window.FinalRomAndroid?.hasAllFilesAccess?.());
	} catch {
		return false;
	}
}
function requestAllFilesAccess() {
	if (!isNativeAndroid()) return;
	ensureGlobalHooks();
	window.FinalRomAndroid?.requestAllFilesAccess?.();
}
function onStoragePermissionChange(listener) {
	ensureGlobalHooks();
	permissionListeners.add(listener);
	return () => permissionListeners.delete(listener);
}
function pickNativeFiles(multiple) {
	if (!isNativeAndroid() || !window.FinalRomAndroid?.pickNativeFiles) return Promise.resolve([]);
	ensureGlobalHooks();
	const cbId = `pick-${Date.now()}-${Math.random().toString(36).slice(2)}`;
	return new Promise((resolve) => {
		pendingPicks.set(cbId, resolve);
		window.FinalRomAndroid.pickNativeFiles(cbId, multiple);
	});
}
function inspectNativeFile(uri) {
	if (!isNativeAndroid() || !window.FinalRomAndroid?.inspectNativeFile) return {};
	try {
		const raw = window.FinalRomAndroid.inspectNativeFile(uri);
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
}
function makeJobId(prefix) {
	return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function runNative3dsJob(params) {
	if (!isNativeAndroid() || !window.FinalRomAndroid?.startNative3dsJob) return Promise.reject(/* @__PURE__ */ new Error("Native Android 3DS engine unavailable"));
	if (params.signal?.aborted) {
		const err = /* @__PURE__ */ new Error("Cancelled");
		err.name = "AbortError";
		return Promise.reject(err);
	}
	ensureGlobalHooks();
	const jobId = makeJobId("3ds");
	return new Promise((resolve, reject) => {
		const onAbort = () => {
			window.FinalRomAndroid?.cancelNativeJob?.(jobId);
		};
		params.signal?.addEventListener("abort", onAbort, { once: true });
		pendingJobs.set(jobId, {
			onProgress: params.onProgress,
			resolve: (res) => {
				params.signal?.removeEventListener("abort", onAbort);
				resolve(res);
			},
			reject: (err) => {
				params.signal?.removeEventListener("abort", onAbort);
				reject(err);
			}
		});
		window.FinalRomAndroid.startNative3dsJob(jobId, params.action, params.uri, params.outputName, params.keysText || "", params.trim);
	});
}
function runNativeChdJob(params) {
	if (!isNativeAndroid() || !window.FinalRomAndroid?.startNativeChdJob) return Promise.reject(/* @__PURE__ */ new Error("Native Android CHD engine unavailable"));
	if (params.signal?.aborted) {
		const err = /* @__PURE__ */ new Error("Cancelled");
		err.name = "AbortError";
		return Promise.reject(err);
	}
	ensureGlobalHooks();
	const jobId = makeJobId("chd");
	return new Promise((resolve, reject) => {
		const onAbort = () => {
			window.FinalRomAndroid?.cancelNativeJob?.(jobId);
		};
		params.signal?.addEventListener("abort", onAbort, { once: true });
		pendingJobs.set(jobId, {
			onProgress: params.onProgress,
			resolve: (res) => {
				params.signal?.removeEventListener("abort", onAbort);
				resolve({
					savedPath: res.savedPath,
					outputName: res.outputName
				});
			},
			reject: (err) => {
				params.signal?.removeEventListener("abort", onAbort);
				reject(err);
			}
		});
		window.FinalRomAndroid.startNativeChdJob(jobId, params.action, params.uri, params.outputName, params.isDvd);
	});
}
// src/utils/format.ts
function formatBytes(bytes, locale = "en") {
	if (bytes <= 0) return "0 B";
	const units = [
		"B",
		"KB",
		"MB",
		"GB",
		"TB"
	];
	let val = bytes;
	let u = 0;
	while (val >= 1024 && u < units.length - 1) {
		val /= 1024;
		u++;
	}
	const decimals = u === 0 ? 0 : val >= 100 ? 0 : 1;
	try {
		return `${new Intl.NumberFormat(locale, {
			minimumFractionDigits: decimals,
			maximumFractionDigits: decimals
		}).format(val)} ${units[u]}`;
	} catch {
		return `${val.toFixed(decimals)} ${units[u]}`;
	}
}
function formatDuration(ms) {
	const totalSec = Math.max(1, Math.round(ms / 1e3));
	if (totalSec < 60) return `${totalSec}s`;
	const min = Math.floor(totalSec / 60);
	const sec = totalSec % 60;
	if (min < 60) return sec > 0 ? `${min}min ${sec}s` : `${min}min`;
	const hr = Math.floor(min / 60);
	const remMin = min % 60;
	return remMin > 0 ? `${hr}h ${remMin}min` : `${hr}h`;
}
function triggerBrowserDownload(blob, filename) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function readBlobSliceAsBase64(slice) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const res = typeof reader.result === "string" ? reader.result : "";
			const comma = res.indexOf(",");
			resolve(comma >= 0 ? res.slice(comma + 1) : "");
		};
		reader.onerror = () => reject(reader.error ?? /* @__PURE__ */ new Error("Failed to encode download chunk"));
		reader.readAsDataURL(slice);
	});
}
async function saveViaLoopbackServer(blob, filename) {
	const info = getSaveServerInfo();
	if (!info) return null;
	try {
		const mime = blob.type || "application/octet-stream";
		const endpoint = `${info.url}?token=${encodeURIComponent(info.token)}&name=${encodeURIComponent(filename)}&mime=${encodeURIComponent(mime)}`;
		const res = await fetch(endpoint, {
			method: "POST",
			body: blob
		});
		if (!res.ok) return null;
		return (await res.json()).path || `Downloads/FinalROM/${filename}`;
	} catch {
		return null;
	}
}
async function saveViaAndroidBridge(bridge, blob, filename) {
	const id = bridge.beginDownload(filename, blob.type || "application/octet-stream");
	if (!id) return null;
	const CHUNK_BYTES = 2097152;
	try {
		for (let offset = 0; offset < blob.size; offset += CHUNK_BYTES) {
			const b64 = await readBlobSliceAsBase64(blob.slice(offset, Math.min(blob.size, offset + CHUNK_BYTES)));
			if (!bridge.writeChunk(id, b64)) {
				bridge.abortDownload(id);
				return null;
			}
		}
		const savedPath = bridge.finishDownload(id);
		return savedPath.length > 0 ? savedPath : null;
	} catch {
		bridge.abortDownload(id);
		return null;
	}
}
async function downloadBlobAsync(blob, filename) {
	const bridge = typeof window !== "undefined" ? window.FinalRomAndroid : void 0;
	if (bridge) {
		const loopbackPath = await saveViaLoopbackServer(blob, filename);
		if (loopbackPath) return { savedPath: loopbackPath };
		const chunkPath = await saveViaAndroidBridge(bridge, blob, filename);
		if (chunkPath) return { savedPath: chunkPath };
	}
	triggerBrowserDownload(blob, filename);
	return {};
}
function downloadBlob(blob, filename) {
	downloadBlobAsync(blob, filename);
}
function getExtension$1(name) {
	const dot = name.lastIndexOf(".");
	return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}
function getStem(name) {
	const dot = name.lastIndexOf(".");
	return dot === -1 ? name : name.slice(0, dot);
}
// node_modules/react/cjs/react-jsx-runtime.production.js
/**
* @license React
* react-jsx-runtime.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_jsx_runtime_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	function jsxProd(type, config, maybeKey) {
		var key = null;
		void 0 !== maybeKey && (key = "" + maybeKey);
		void 0 !== config.key && (key = "" + config.key);
		if ("key" in config) {
			maybeKey = {};
			for (var propName in config) "key" !== propName && (maybeKey[propName] = config[propName]);
		} else maybeKey = config;
		config = maybeKey.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== config ? config : null,
			props: maybeKey
		};
	}
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.jsx = jsxProd;
	exports.jsxs = jsxProd;
}));
// src/components/AppContext.tsx
var import_jsx_runtime = (/* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_jsx_runtime_production();
})))();
var AppContext = (0, import_react.createContext)(null);
var snackId = 1;
var AppProvider = ({ children }) => {
	const [settings, setSettings] = (0, import_react.useState)(() => loadSettings());
	const [themeFlavor, setThemeFlavor] = (0, import_react.useState)(() => applyThemeToDocument(loadSettings()));
	const [snacks, setSnacks] = (0, import_react.useState)([]);
	const locale = (0, import_react.useMemo)(() => resolveLocale(settings.languageCode), [settings.languageCode]);
	(0, import_react.useEffect)(() => {
		saveSettings(settings);
		setThemeFlavor(applyThemeToDocument(settings));
	}, [settings]);
	(0, import_react.useEffect)(() => {
		document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
		document.documentElement.lang = locale;
	}, [locale]);
	const updateSettings = (0, import_react.useCallback)((patch) => {
		setSettings((prev) => ({
			...prev,
			...patch
		}));
	}, []);
	const t = (0, import_react.useCallback)((key, params) => translate(locale, key, params), [locale]);
	const pushSnack = (0, import_react.useCallback)((item, durationMs = 5e3) => {
		const id = snackId++;
		setSnacks((prev) => [...prev.slice(-2), {
			...item,
			id
		}]);
		setTimeout(() => {
			setSnacks((prev) => prev.filter((s) => s.id !== id));
		}, durationMs);
	}, []);
	const showInfo = (0, import_react.useCallback)((message) => pushSnack({
		kind: "info",
		message
	}, 5e3), [pushSnack]);
	const showWarning = (0, import_react.useCallback)((message) => pushSnack({
		kind: "warning",
		message
	}, 5500), [pushSnack]);
	const showError = (0, import_react.useCallback)((message) => pushSnack({
		kind: "error",
		message
	}, 9e3), [pushSnack]);
	const showSaved = (0, import_react.useCallback)((filename, blob, trailing) => {
		const base = t("savedToFile", { name: filename });
		const msg = trailing ? `${base} (${trailing})` : base;
		pushSnack({
			kind: "saved",
			message: msg,
			actionLabel: blob ? t("btnDownload") : void 0,
			onAction: blob ? () => downloadBlob(blob, filename) : void 0
		}, 6500);
	}, [pushSnack, t]);
	const dismissSnack = (id) => {
		setSnacks((prev) => prev.filter((s) => s.id !== id));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppContext.Provider, {
		value: {
			settings,
			updateSettings,
			locale,
			themeFlavor,
			t,
			showInfo,
			showWarning,
			showError,
			showSaved
		},
		children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "pointer-events-none fixed bottom-24 left-0 right-0 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6",
			children: snacks.map((s) => {
				const style = s.kind === "error" || s.kind === "warning" ? {
					background: s.kind === "error" ? "color-mix(in srgb, var(--md-error) 88%, rgba(16,18,28,0.6))" : "color-mix(in srgb, var(--md-warning) 90%, rgba(16,18,28,0.4))",
					color: s.kind === "error" ? "var(--md-on-error)" : "var(--md-on-warning)",
					borderColor: "rgba(255, 255, 255, 0.25)"
				} : {
					background: "var(--glass-bg-elevated)",
					color: "var(--md-on-surface)",
					borderColor: "var(--glass-border)",
					boxShadow: "inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)"
				};
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style,
					className: "tab-panel-animate pointer-events-auto flex max-w-xl items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium backdrop-blur-2xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "flex-1 select-text break-words",
							children: s.message
						}),
						s.actionLabel && s.onAction && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: s.onAction,
							className: "glass-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25 cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), s.actionLabel]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => dismissSnack(s.id),
							className: "glass-press flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full opacity-80 hover:opacity-100 cursor-pointer",
							"aria-label": "Dismiss",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})
					]
				}, s.id);
			})
		})]
	});
};
function useApp() {
	const ctx = (0, import_react.useContext)(AppContext);
	if (!ctx) throw new Error("useApp must be used inside AppProvider");
	return ctx;
}
// src/components/AndroidStorageBanner.tsx
var AndroidStorageBanner = () => {
	const { t } = useApp();
	const [native] = (0, import_react.useState)(() => isNativeAndroid());
	const [granted, setGranted] = (0, import_react.useState)(() => hasAllFilesAccess());
	(0, import_react.useEffect)(() => {
		if (!native) return;
		setGranted(hasAllFilesAccess());
		const unsub = onStoragePermissionChange((ok) => setGranted(ok));
		const onFocus = () => setGranted(hasAllFilesAccess());
		window.addEventListener("focus", onFocus);
		return () => {
			unsub();
			window.removeEventListener("focus", onFocus);
		};
	}, [native]);
	if (!native || granted) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "glass-card glass-refract-rim flex items-center justify-between gap-3 px-4 py-3",
		style: { borderColor: "color-mix(in srgb, var(--md-primary) 42%, var(--glass-border))" },
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-w-0 items-center gap-2.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HardDrive, {
				className: "h-4 w-4 shrink-0",
				style: { color: "var(--md-primary)" }
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-medium leading-snug",
				children: t("androidStorageBanner")
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: () => requestAllFilesAccess(),
			className: "m3-filled-btn shrink-0 !min-h-[36px] !py-1.5 !px-3.5 text-xs whitespace-nowrap",
			children: t("androidStorageGrantBtn")
		})]
	});
};
// src/components/DragDropZone.tsx
async function collectEntryFiles(entry, prefix = "") {
	if (entry.isFile) {
		const fileEntry = entry;
		return new Promise((resolve) => {
			fileEntry.file((file) => {
				const relPath = prefix ? `${prefix}/${file.name}` : file.name;
				Object.defineProperty(file, "webkitRelativePath", {
					value: relPath,
					configurable: true
				});
				resolve([file]);
			}, () => resolve([]));
		});
	}
	if (entry.isDirectory) {
		const reader = entry.createReader();
		const allEntries = [];
		const readBatch = () => new Promise((resolve) => reader.readEntries(resolve, () => resolve([])));
		while (true) {
			const batch = await readBatch();
			if (batch.length === 0) break;
			allEntries.push(...batch);
		}
		const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
		return (await Promise.all(allEntries.map((child) => collectEntryFiles(child, nextPrefix)))).flat();
	}
	return [];
}
var DragDropZone = ({ hintText, onFilesDropped, onFolderDropped, compact = false, className = "", children }) => {
	const { t } = useApp();
	const [isDragging, setIsDragging] = (0, import_react.useState)(false);
	const depthRef = (0, import_react.useRef)(0);
	const handleDragEnter = (e) => {
		e.preventDefault();
		e.stopPropagation();
		depthRef.current += 1;
		setIsDragging(true);
	};
	const handleDragOver = (e) => {
		e.preventDefault();
		e.stopPropagation();
	};
	const handleDragLeave = (e) => {
		e.preventDefault();
		e.stopPropagation();
		depthRef.current = Math.max(0, depthRef.current - 1);
		if (depthRef.current === 0) setIsDragging(false);
	};
	const handleDrop = async (e) => {
		e.preventDefault();
		e.stopPropagation();
		depthRef.current = 0;
		setIsDragging(false);
		if (onFolderDropped && e.dataTransfer.items && e.dataTransfer.items.length > 0) {
			for (let i = 0; i < e.dataTransfer.items.length; i++) {
				const entry = e.dataTransfer.items[i].webkitGetAsEntry?.();
				if (entry && entry.isDirectory) {
					const files = await collectEntryFiles(entry);
					onFolderDropped({
						name: entry.name,
						files
					});
					return;
				}
			}
			onFolderDropped({
				name: "",
				files: Array.from(e.dataTransfer.files)
			});
			return;
		}
		if (onFilesDropped) {
			if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
				const collected = [];
				let hasDir = false;
				for (let i = 0; i < e.dataTransfer.items.length; i++) {
					const entry = e.dataTransfer.items[i].webkitGetAsEntry?.();
					if (entry?.isDirectory) {
						hasDir = true;
						collected.push(...await collectEntryFiles(entry));
					}
				}
				if (hasDir && collected.length > 0) {
					onFilesDropped(collected);
					return;
				}
			}
			const files = Array.from(e.dataTransfer.files);
			if (files.length > 0) onFilesDropped(files);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		onDragEnter: handleDragEnter,
		onDragOver: handleDragOver,
		onDragLeave: handleDragLeave,
		onDrop: handleDrop,
		className: `relative ${className}`,
		children: [children, isDragging && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			style: { background: "color-mix(in srgb, var(--md-primary-container) 55%, transparent)" },
			className: "absolute inset-0 z-30 flex items-center justify-center rounded-2xl p-3 backdrop-blur-md transition-opacity",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					background: "var(--glass-bg-elevated)",
					borderColor: "var(--md-primary)",
					boxShadow: "inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)"
				},
				className: `flex items-center justify-center border backdrop-blur-2xl ${compact ? "gap-2 rounded-2xl px-4 py-3" : "flex-col gap-3 rounded-3xl px-8 py-6 text-center"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, {
					style: { color: "var(--md-primary)" },
					className: compact ? "h-6 w-6 shrink-0" : "h-14 w-14"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: compact ? "text-sm font-semibold" : "text-base font-bold",
					children: hintText
				}), !compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					style: { color: "var(--md-on-surface-variant)" },
					className: "mt-1 text-xs",
					children: t("dragDropSubtext")
				})] })]
			})
		})]
	});
};
// src/engines/hasher.ts
var CRC32_TABLES = (() => {
	const tables = /* @__PURE__ */ new Uint32Array(2048);
	for (let i = 0; i < 256; i++) {
		let c = i;
		for (let j = 0; j < 8; j++) c = (c & 1) !== 0 ? 0xedb88320 ^ c >>> 1 : c >>> 1;
		tables[i] = c >>> 0;
	}
	for (let t = 1; t < 8; t++) {
		const prevOff = (t - 1) * 256;
		const curOff = t * 256;
		for (let i = 0; i < 256; i++) {
			const p = tables[prevOff + i];
			tables[curOff + i] = (p >>> 8 ^ tables[p & 255]) >>> 0;
		}
	}
	return tables;
})();
var CRC16_TABLE = [
	0,
	4129,
	8258,
	12387,
	16516,
	20645,
	24774,
	28903,
	33032,
	37161,
	41290,
	45419,
	49548,
	53677,
	57806,
	61935,
	4657,
	528,
	12915,
	8786,
	21173,
	17044,
	29431,
	25302,
	37689,
	33560,
	45947,
	41818,
	54205,
	50076,
	62463,
	58334,
	9314,
	13379,
	1056,
	5121,
	25830,
	29895,
	17572,
	21637,
	42346,
	46411,
	34088,
	38153,
	58862,
	62927,
	50604,
	54669,
	13907,
	9842,
	5649,
	1584,
	30423,
	26358,
	22165,
	18100,
	46939,
	42874,
	38681,
	34616,
	63455,
	59390,
	55197,
	51132,
	18628,
	22757,
	26758,
	30887,
	2112,
	6241,
	10242,
	14371,
	51660,
	55789,
	59790,
	63919,
	35144,
	39273,
	43274,
	47403,
	23285,
	19156,
	31415,
	27286,
	6769,
	2640,
	14899,
	10770,
	56317,
	52188,
	64447,
	60318,
	39801,
	35672,
	47931,
	43802,
	27814,
	31879,
	19684,
	23749,
	11298,
	15363,
	3168,
	7233,
	60846,
	64911,
	52716,
	56781,
	44330,
	48395,
	36200,
	40265,
	32407,
	28342,
	24277,
	20212,
	15891,
	11826,
	7761,
	3696,
	65439,
	61374,
	57309,
	53244,
	48923,
	44858,
	40793,
	36728,
	37256,
	33193,
	45514,
	41451,
	53516,
	49453,
	61774,
	57711,
	4224,
	161,
	12482,
	8419,
	20484,
	16421,
	28742,
	24679,
	33721,
	37784,
	41979,
	46042,
	49981,
	54044,
	58239,
	62302,
	689,
	4752,
	8947,
	13010,
	16949,
	21012,
	25207,
	29270,
	46570,
	42443,
	38312,
	34185,
	62830,
	58703,
	54572,
	50445,
	13538,
	9411,
	5280,
	1153,
	29798,
	25671,
	21540,
	17413,
	42971,
	47098,
	34713,
	38840,
	59231,
	63358,
	50973,
	55100,
	9939,
	14066,
	1681,
	5808,
	26199,
	30326,
	17941,
	22068,
	55628,
	51565,
	63758,
	59695,
	39368,
	35305,
	47498,
	43435,
	22596,
	18533,
	30726,
	26663,
	6336,
	2273,
	14466,
	10403,
	52093,
	56156,
	60223,
	64286,
	35833,
	39896,
	43963,
	48026,
	19061,
	23124,
	27191,
	31254,
	2801,
	6864,
	10931,
	14994,
	64814,
	60687,
	56684,
	52557,
	48554,
	44427,
	40424,
	36297,
	31782,
	27655,
	23652,
	19525,
	15522,
	11395,
	7392,
	3265,
	61215,
	65342,
	53085,
	57212,
	44955,
	49082,
	36825,
	40952,
	28183,
	32310,
	20053,
	24180,
	11923,
	16050,
	3793,
	7920
];
var Crc32 = class {
	crc = 0xffffffff;
	update(bytes, start = 0, end = bytes.length) {
		let crc = this.crc >>> 0;
		const t = CRC32_TABLES;
		let i = start;
		const limit = end - 7;
		while (i < limit) {
			const lo = (bytes[i] | bytes[i + 1] << 8 | bytes[i + 2] << 16 | bytes[i + 3] << 24) ^ crc;
			const hi = bytes[i + 4] | bytes[i + 5] << 8 | bytes[i + 6] << 16 | bytes[i + 7] << 24;
			crc = (t[1792 + (lo & 255)] ^ t[1536 + (lo >>> 8 & 255)] ^ t[1280 + (lo >>> 16 & 255)] ^ t[1024 + (lo >>> 24 & 255)] ^ t[768 + (hi & 255)] ^ t[512 + (hi >>> 8 & 255)] ^ t[256 + (hi >>> 16 & 255)] ^ t[hi >>> 24 & 255]) >>> 0;
			i += 8;
		}
		while (i < end) crc = t[(crc ^ bytes[i++]) & 255] ^ crc >>> 8;
		this.crc = crc >>> 0;
	}
	get value() {
		return (this.crc ^ 0xffffffff) >>> 0;
	}
	get hex() {
		return this.value.toString(16).padStart(8, "0").toUpperCase();
	}
};
function crc32Bytes(bytes, start = 0, end = bytes.length) {
	const c = new Crc32();
	c.update(bytes, start, end);
	return c.value;
}
function crc16Calculate(data) {
	let crc = 65535;
	for (let i = 0; i < data.length; i++) crc = (crc << 8 ^ CRC16_TABLE[(crc >> 8 ^ data[i]) & 255]) & 65535;
	return crc;
}
async function crc32OfFile(file) {
	const crc = new Crc32();
	const chunkSize = 4194304;
	for (let offset = 0; offset < file.size; offset += chunkSize) {
		const slice = await file.slice(offset, Math.min(offset + chunkSize, file.size)).arrayBuffer();
		crc.update(new Uint8Array(slice));
	}
	return crc.value;
}
var MD5_K = /* @__PURE__ */ new Uint32Array(64);
for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
var Sha1Digest = class {
	h0 = 0x67452301;
	h1 = 0xefcdab89;
	h2 = 0x98badcfe;
	h3 = 271733878;
	h4 = 0xc3d2e1f0;
	buf = /* @__PURE__ */ new Uint8Array(64);
	bufLen = 0;
	totalBytes = 0;
	w = /* @__PURE__ */ new Uint32Array(80);
	processBlock(block, offset) {
		const w = this.w;
		for (let i = 0; i < 16; i++) {
			const j = offset + i * 4;
			w[i] = (block[j] << 24 | block[j + 1] << 16 | block[j + 2] << 8 | block[j + 3]) >>> 0;
		}
		for (let i = 16; i < 80; i++) {
			const n = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
			w[i] = (n << 1 | n >>> 31) >>> 0;
		}
		let a = this.h0;
		let b = this.h1;
		let c = this.h2;
		let d = this.h3;
		let e = this.h4;
		for (let i = 0; i < 80; i++) {
			let f;
			let k;
			if (i < 20) {
				f = b & c | ~b & d;
				k = 0x5a827999;
			} else if (i < 40) {
				f = b ^ c ^ d;
				k = 0x6ed9eba1;
			} else if (i < 60) {
				f = b & c | b & d | c & d;
				k = 0x8f1bbcdc;
			} else {
				f = b ^ c ^ d;
				k = 0xca62c1d6;
			}
			const temp = (a << 5 | a >>> 27) + f + e + k + w[i] >>> 0;
			e = d;
			d = c;
			c = (b << 30 | b >>> 2) >>> 0;
			b = a;
			a = temp;
		}
		this.h0 = this.h0 + a >>> 0;
		this.h1 = this.h1 + b >>> 0;
		this.h2 = this.h2 + c >>> 0;
		this.h3 = this.h3 + d >>> 0;
		this.h4 = this.h4 + e >>> 0;
	}
	update(data) {
		let i = 0;
		this.totalBytes += data.length;
		if (this.bufLen > 0) {
			const need = 64 - this.bufLen;
			if (data.length < need) {
				this.buf.set(data, this.bufLen);
				this.bufLen += data.length;
				return;
			}
			this.buf.set(data.subarray(0, need), this.bufLen);
			this.processBlock(this.buf, 0);
			this.bufLen = 0;
			i = need;
		}
		while (i + 64 <= data.length) {
			this.processBlock(data, i);
			i += 64;
		}
		if (i < data.length) {
			this.buf.set(data.subarray(i), 0);
			this.bufLen = data.length - i;
		}
	}
	digest() {
		const rem = this.bufLen;
		const zeroPad = rem < 56 ? 56 - rem : 120 - rem;
		const tail = new Uint8Array(zeroPad + 8);
		tail[0] = 128;
		const bitLen = BigInt(this.totalBytes) * 8n;
		new DataView(tail.buffer).setBigUint64(zeroPad, bitLen, false);
		this.update(tail);
		const out = /* @__PURE__ */ new Uint8Array(20);
		const outDv = new DataView(out.buffer);
		outDv.setUint32(0, this.h0, false);
		outDv.setUint32(4, this.h1, false);
		outDv.setUint32(8, this.h2, false);
		outDv.setUint32(12, this.h3, false);
		outDv.setUint32(16, this.h4, false);
		return out;
	}
	hex() {
		const raw = this.digest();
		return Array.from(raw, (b) => b.toString(16).padStart(2, "0")).join("");
	}
};
var SHA256_K = new Uint32Array([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]);
var Sha256Digest = class {
	h = new Uint32Array([
		0x6a09e667,
		0xbb67ae85,
		0x3c6ef372,
		0xa54ff53a,
		0x510e527f,
		0x9b05688c,
		528734635,
		0x5be0cd19
	]);
	buf = /* @__PURE__ */ new Uint8Array(64);
	bufLen = 0;
	totalBytes = 0;
	w = /* @__PURE__ */ new Uint32Array(64);
	processBlock(block, offset) {
		const w = this.w;
		for (let i = 0; i < 16; i++) {
			const j = offset + i * 4;
			w[i] = (block[j] << 24 | block[j + 1] << 16 | block[j + 2] << 8 | block[j + 3]) >>> 0;
		}
		for (let i = 16; i < 64; i++) {
			const v15 = w[i - 15];
			const v2 = w[i - 2];
			const s0 = (v15 >>> 7 | v15 << 25) ^ (v15 >>> 18 | v15 << 14) ^ v15 >>> 3;
			const s1 = (v2 >>> 17 | v2 << 15) ^ (v2 >>> 19 | v2 << 13) ^ v2 >>> 10;
			w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
		}
		let a = this.h[0];
		let b = this.h[1];
		let c = this.h[2];
		let d = this.h[3];
		let e = this.h[4];
		let f = this.h[5];
		let g = this.h[6];
		let hh = this.h[7];
		for (let i = 0; i < 64; i++) {
			const S1 = (e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7);
			const ch = e & f ^ ~e & g;
			const temp1 = hh + S1 + ch + SHA256_K[i] + w[i] >>> 0;
			const temp2 = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) >>> 0;
			hh = g;
			g = f;
			f = e;
			e = d + temp1 >>> 0;
			d = c;
			c = b;
			b = a;
			a = temp1 + temp2 >>> 0;
		}
		this.h[0] = this.h[0] + a >>> 0;
		this.h[1] = this.h[1] + b >>> 0;
		this.h[2] = this.h[2] + c >>> 0;
		this.h[3] = this.h[3] + d >>> 0;
		this.h[4] = this.h[4] + e >>> 0;
		this.h[5] = this.h[5] + f >>> 0;
		this.h[6] = this.h[6] + g >>> 0;
		this.h[7] = this.h[7] + hh >>> 0;
	}
	update(data) {
		let i = 0;
		this.totalBytes += data.length;
		if (this.bufLen > 0) {
			const need = 64 - this.bufLen;
			if (data.length < need) {
				this.buf.set(data, this.bufLen);
				this.bufLen += data.length;
				return;
			}
			this.buf.set(data.subarray(0, need), this.bufLen);
			this.processBlock(this.buf, 0);
			this.bufLen = 0;
			i = need;
		}
		while (i + 64 <= data.length) {
			this.processBlock(data, i);
			i += 64;
		}
		if (i < data.length) {
			this.buf.set(data.subarray(i), 0);
			this.bufLen = data.length - i;
		}
	}
	digest() {
		const rem = this.bufLen;
		const zeroPad = rem < 56 ? 56 - rem : 120 - rem;
		const tail = new Uint8Array(zeroPad + 8);
		tail[0] = 128;
		const bitLen = BigInt(this.totalBytes) * 8n;
		new DataView(tail.buffer).setBigUint64(zeroPad, bitLen, false);
		this.update(tail);
		const out = /* @__PURE__ */ new Uint8Array(32);
		const outDv = new DataView(out.buffer);
		for (let i = 0; i < 8; i++) outDv.setUint32(i * 4, this.h[i], false);
		return out;
	}
	hex() {
		const raw = this.digest();
		let s = "";
		for (let i = 0; i < raw.length; i++) s += raw[i].toString(16).padStart(2, "0");
		return s;
	}
};
// src/engines/threeDs.ts
var ONE_MB = 1048576;
var WORKER_SLAB_BYTES = 8 * ONE_MB;
var MASK_128 = (1n << 128n) - 1n;
var PLAIN_COUNTER = 72057594037927936n;
var EXEFS_COUNTER = 144115188075855872n;
var ROMFS_COUNTER = 216172782113783808n;
var CODE_FILENAME = [
	46,
	99,
	111,
	100,
	101,
	0,
	0,
	0
];
var ICON_FILENAME = [
	105,
	99,
	111,
	110,
	0,
	0,
	0,
	0
];
function rotateLeft(value, rotateBits, maxBits) {
	const mask = (1n << BigInt(maxBits)) - 1n;
	const shift = BigInt(rotateBits % maxBits);
	return value << shift & mask | (value & mask) >> BigInt(maxBits) - shift;
}
function bigIntTo16Bytes(value) {
	const out = /* @__PURE__ */ new Uint8Array(16);
	let tmp = value & MASK_128;
	for (let i = 15; i >= 0; i--) {
		out[i] = Number(tmp & 255n);
		tmp >>= 8n;
	}
	return out;
}
function bigIntFromBytesBE(bytes) {
	let result = 0n;
	for (let i = 0; i < bytes.length; i++) result = result << 8n | BigInt(bytes[i]);
	return result;
}
function readUint64LEAsBigInt(bytes, offset) {
	let result = 0n;
	for (let i = 7; i >= 0; i--) result = result << 8n | BigInt(bytes[offset + i]);
	return result;
}
function readUint32LE(bytes, offset) {
	return (bytes[offset] | bytes[offset + 1] << 8 | bytes[offset + 2] << 16 | bytes[offset + 3] << 24) >>> 0;
}
function asciiEquals(bytes, offset, ascii) {
	if (offset + ascii.length > bytes.length) return false;
	for (let i = 0; i < ascii.length; i++) if (bytes[offset + i] !== ascii.charCodeAt(i)) return false;
	return true;
}
function parseThreeDsKeys(text) {
	let generator = null;
	let keyX0x18 = null;
	let keyX0x1B = null;
	let keyX0x25 = null;
	let keyX0x2C = null;
	let keyX0x3D;
	const commonKeys = {};
	const commonNormalKeys = {};
	for (const rawLine of text.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line || line.startsWith("#") || line.startsWith("//")) continue;
		const eq = line.indexOf("=");
		if (eq === -1) continue;
		const key = line.slice(0, eq).trim().toLowerCase();
		const val = line.slice(eq + 1).trim();
		if (!/^[0-9a-fA-F]+$/.test(val)) continue;
		const parsed = BigInt("0x" + val);
		switch (key) {
			case "generator":
				generator = parsed;
				break;
			case "slot0x18keyx":
			case "keyx0x18":
				keyX0x18 = parsed;
				break;
			case "slot0x1bkeyx":
			case "keyx0x1b":
				keyX0x1B = parsed;
				break;
			case "slot0x25keyx":
			case "keyx0x25":
				keyX0x25 = parsed;
				break;
			case "slot0x2ckeyx":
			case "keyx0x2c":
				keyX0x2C = parsed;
				break;
			case "slot0x3dkeyx":
			case "keyx0x3d":
				keyX0x3D = parsed;
				break;
			case "slot0x3dkeyy":
			case "keyy0x3d":
				if (commonKeys[0] === void 0) commonKeys[0] = parsed;
				break;
			case "slot0x3dkeyn":
			case "keyn0x3d":
				commonNormalKeys[0] = parsed;
				break;
			default: {
				const mn = key.match(/^common(?:_?key_?|key)?(\d+)n$/);
				if (mn) {
					commonNormalKeys[Number(mn[1])] = parsed;
					break;
				}
				const m = key.match(/^common(?:_?key_?|key)?(\d+)$/);
				if (m) commonKeys[Number(m[1])] = parsed;
				break;
			}
		}
	}
	if (generator === null || keyX0x18 === null || keyX0x1B === null || keyX0x25 === null || keyX0x2C === null) throw new Error("Missing required keys (generator, slot0x18KeyX, slot0x1BKeyX, slot0x25KeyX, slot0x2CKeyX) in 3dskeys.txt");
	return {
		generator,
		keyX0x18,
		keyX0x1B,
		keyX0x25,
		keyX0x2C,
		keyX0x3D,
		commonKeys,
		commonNormalKeys
	};
}
function deriveNormalKey(keys, keyX, keyY) {
	return rotateLeft((rotateLeft(keyX, 2, 128) ^ keyY) + keys.generator, 87, 128);
}
function keyXForCryptoMethod(keys, cryptoMethod) {
	switch (cryptoMethod) {
		case 0: return keys.keyX0x2C;
		case 1: return keys.keyX0x25;
		case 10: return keys.keyX0x18;
		case 11: return keys.keyX0x1B;
		default: return keys.keyX0x2C;
	}
}
function cryptoMethodName(cryptoMethod) {
	switch (cryptoMethod) {
		case 1: return "Key 0x25";
		case 10: return "Key 0x18";
		case 11: return "Key 0x1B";
		default: return "Key 0x2C";
	}
}
var AES_SBOX = new Uint8Array([
	99,
	124,
	119,
	123,
	242,
	107,
	111,
	197,
	48,
	1,
	103,
	43,
	254,
	215,
	171,
	118,
	202,
	130,
	201,
	125,
	250,
	89,
	71,
	240,
	173,
	212,
	162,
	175,
	156,
	164,
	114,
	192,
	183,
	253,
	147,
	38,
	54,
	63,
	247,
	204,
	52,
	165,
	229,
	241,
	113,
	216,
	49,
	21,
	4,
	199,
	35,
	195,
	24,
	150,
	5,
	154,
	7,
	18,
	128,
	226,
	235,
	39,
	178,
	117,
	9,
	131,
	44,
	26,
	27,
	110,
	90,
	160,
	82,
	59,
	214,
	179,
	41,
	227,
	47,
	132,
	83,
	209,
	0,
	237,
	32,
	252,
	177,
	91,
	106,
	203,
	190,
	57,
	74,
	76,
	88,
	207,
	208,
	239,
	170,
	251,
	67,
	77,
	51,
	133,
	69,
	249,
	2,
	127,
	80,
	60,
	159,
	168,
	81,
	163,
	64,
	143,
	146,
	157,
	56,
	245,
	188,
	182,
	218,
	33,
	16,
	255,
	243,
	210,
	205,
	12,
	19,
	236,
	95,
	151,
	68,
	23,
	196,
	167,
	126,
	61,
	100,
	93,
	25,
	115,
	96,
	129,
	79,
	220,
	34,
	42,
	144,
	136,
	70,
	238,
	184,
	20,
	222,
	94,
	11,
	219,
	224,
	50,
	58,
	10,
	73,
	6,
	36,
	92,
	194,
	211,
	172,
	98,
	145,
	149,
	228,
	121,
	231,
	200,
	55,
	109,
	141,
	213,
	78,
	169,
	108,
	86,
	244,
	234,
	101,
	122,
	174,
	8,
	186,
	120,
	37,
	46,
	28,
	166,
	180,
	198,
	232,
	221,
	116,
	31,
	75,
	189,
	139,
	138,
	112,
	62,
	181,
	102,
	72,
	3,
	246,
	14,
	97,
	53,
	87,
	185,
	134,
	193,
	29,
	158,
	225,
	248,
	152,
	17,
	105,
	217,
	142,
	148,
	155,
	30,
	135,
	233,
	206,
	85,
	40,
	223,
	140,
	161,
	137,
	13,
	191,
	230,
	66,
	104,
	65,
	153,
	45,
	15,
	176,
	84,
	187,
	22
]);
var AES_RCON = [
	1,
	2,
	4,
	8,
	16,
	32,
	64,
	128,
	27,
	54
];
function expandAes128Key$1(key) {
	const w = /* @__PURE__ */ new Uint8Array(176);
	w.set(key);
	for (let i = 16; i < 176; i += 4) {
		let t0 = w[i - 4];
		let t1 = w[i - 3];
		let t2 = w[i - 2];
		let t3 = w[i - 1];
		if (i % 16 === 0) {
			const tmp = t0;
			t0 = AES_SBOX[t1] ^ AES_RCON[i / 16 - 1];
			t1 = AES_SBOX[t2];
			t2 = AES_SBOX[t3];
			t3 = AES_SBOX[tmp];
		}
		w[i] = w[i - 16] ^ t0;
		w[i + 1] = w[i - 15] ^ t1;
		w[i + 2] = w[i - 14] ^ t2;
		w[i + 3] = w[i - 13] ^ t3;
	}
	return w;
}
function xtime$1(x) {
	return (x << 1 ^ ((x & 128) !== 0 ? 27 : 0)) & 255;
}
function aesEncryptBlock(rk, inp, out) {
	const s = /* @__PURE__ */ new Uint8Array(16);
	for (let i = 0; i < 16; i++) s[i] = inp[i] ^ rk[i];
	for (let round = 1; round <= 10; round++) {
		for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
		let t = s[1];
		s[1] = s[5];
		s[5] = s[9];
		s[9] = s[13];
		s[13] = t;
		t = s[2];
		s[2] = s[10];
		s[10] = t;
		t = s[6];
		s[6] = s[14];
		s[14] = t;
		t = s[15];
		s[15] = s[11];
		s[11] = s[7];
		s[7] = s[3];
		s[3] = t;
		if (round < 10) for (let c = 0; c < 16; c += 4) {
			const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
			const u = a0 ^ a1 ^ a2 ^ a3;
			s[c] ^= u ^ xtime$1(a0 ^ a1);
			s[c + 1] ^= u ^ xtime$1(a1 ^ a2);
			s[c + 2] ^= u ^ xtime$1(a2 ^ a3);
			s[c + 3] ^= u ^ xtime$1(a3 ^ a0);
		}
		const rOff = round * 16;
		for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];
	}
	out.set(s);
}
var AesCtrStream = class {
	keyBytes;
	counter;
	cryptoKeyPromise = null;
	rk = null;
	constructor(key, initialCounter) {
		this.keyBytes = bigIntTo16Bytes(key);
		this.counter = initialCounter & MASK_128;
		if (typeof crypto !== "undefined" && crypto.subtle) this.cryptoKeyPromise = crypto.subtle.importKey("raw", this.keyBytes.buffer, { name: "AES-CTR" }, false, ["encrypt"]).catch(() => null);
	}
	async process(data) {
		if (data.length === 0) return data;
		const ctrBytes = bigIntTo16Bytes(this.counter);
		const blocks = Math.ceil(data.length / 16);
		if (this.cryptoKeyPromise) try {
			const key = await this.cryptoKeyPromise;
			if (key) {
				const result = await crypto.subtle.encrypt({
					name: "AES-CTR",
					counter: ctrBytes.buffer,
					length: 128
				}, key, data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
				this.counter = this.counter + BigInt(blocks) & MASK_128;
				return new Uint8Array(result);
			}
		} catch {}
		if (!this.rk) this.rk = expandAes128Key$1(this.keyBytes);
		const out = new Uint8Array(data.length);
		const keystream = /* @__PURE__ */ new Uint8Array(16);
		const ctrBlock = /* @__PURE__ */ new Uint8Array(16);
		for (let off = 0; off < data.length; off += 16) {
			ctrBlock.set(bigIntTo16Bytes(this.counter));
			aesEncryptBlock(this.rk, ctrBlock, keystream);
			this.counter = this.counter + 1n & MASK_128;
			const limit = Math.min(16, data.length - off);
			for (let i = 0; i < limit; i++) out[off + i] = data[off + i] ^ keystream[i];
		}
		return out;
	}
};
async function readFileRange(file, start, length) {
	if (length <= 0 || start >= file.size) return /* @__PURE__ */ new Uint8Array(0);
	const end = Math.min(start + length, file.size);
	return new Uint8Array(await file.slice(start, end).arrayBuffer());
}
function parsePartitionInfo(ncchHeader, partOffSectors, partLenSectors, sectorsize) {
	const titleId = readUint64LEAsBigInt(ncchHeader, 264);
	return {
		partOffSectors,
		partLenSectors,
		partBase: partOffSectors * sectorsize,
		ncchFlags: ncchHeader.slice(392, 400),
		keyY: bigIntFromBytesBE(ncchHeader.subarray(0, 16)),
		titleId,
		plainIV: (titleId << 64n | PLAIN_COUNTER) & MASK_128,
		exefsIV: (titleId << 64n | EXEFS_COUNTER) & MASK_128,
		romfsIV: (titleId << 64n | ROMFS_COUNTER) & MASK_128,
		exhdrLen: readUint32LE(ncchHeader, 384),
		exefsOff: readUint32LE(ncchHeader, 416),
		exefsLen: readUint32LE(ncchHeader, 420),
		romfsOff: readUint32LE(ncchHeader, 432),
		romfsLen: readUint32LE(ncchHeader, 436)
	};
}
function buildPatchedBlob(file, totalLength, patches) {
	const sorted = [...patches].sort((a, b) => a.start - b.start);
	const parts = [];
	let cursor = 0;
	for (const p of sorted) {
		if (p.start >= totalLength) break;
		if (p.start > cursor) parts.push(file.slice(cursor, p.start));
		const clampedEnd = Math.min(p.end, totalLength);
		if (p.data instanceof Blob) {
			const targetLen = clampedEnd - p.start;
			parts.push(targetLen < p.data.size ? p.data.slice(0, targetLen) : p.data);
		} else {
			const slice = clampedEnd < p.end ? p.data.subarray(0, clampedEnd - p.start) : p.data;
			parts.push(slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength));
		}
		cursor = clampedEnd;
	}
	if (cursor < totalLength) parts.push(file.slice(cursor, totalLength));
	return new Blob(parts, { type: "application/octet-stream" });
}
var ThreeDsWorkerPool = class {
	workers = [];
	pending = [];
	rr = 0;
	nextId = 1;
	nextSession = 1;
	size;
	constructor(count) {
		const hw = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
		this.size = Math.min(8, Math.max(2, count ?? hw));
	}
	ensureStarted() {
		if (typeof Worker === "undefined") return false;
		if (this.workers.length > 0) return true;
		try {
			for (let i = 0; i < this.size; i++) {
				const w = new Worker(new URL(
					/* @vite-ignore */
					"/assets/threeDsWorker-BDaaacuE.js",
					"" + import.meta.url
				), { type: "module" });
				const map = /* @__PURE__ */ new Map();
				w.onmessage = (ev) => {
					const d = ev.data;
					const entry = map.get(d.id);
					if (!entry) return;
					if (d.progress !== void 0) {
						entry.onProgress?.(d.progress);
						return;
					}
					map.delete(d.id);
					if (d.ok) entry.resolve(d.buffer);
					else entry.reject(new Error(d.error || "Worker error"));
				};
				w.onerror = (err) => {
					for (const entry of map.values()) entry.reject(new Error(err.message || "Worker crashed"));
					map.clear();
				};
				this.workers.push(w);
				this.pending.push(map);
			}
			return true;
		} catch {
			this.terminate();
			return false;
		}
	}
	callWorker(workerIdx, payload, transfer, onProgress) {
		const id = this.nextId++;
		const w = this.workers[workerIdx];
		const map = this.pending[workerIdx];
		return new Promise((resolve, reject) => {
			map.set(id, {
				resolve,
				reject,
				onProgress
			});
			w.postMessage({
				...payload,
				id
			}, transfer ?? []);
		});
	}
	get available() {
		return this.ensureStarted();
	}
	async hashPartition(file, offset, length, onProgress) {
		if (!this.ensureStarted()) {
			const h = new Sha256Digest();
			const chunkSz = 4 * ONE_MB;
			for (let off = 0; off < length; off += chunkSz) {
				const take = Math.min(chunkSz, length - off);
				const buf = await readFileRange(file, offset + off, take);
				h.update(buf);
				onProgress?.((off + buf.length) / length);
			}
			return h.digest();
		}
		const idx = this.rr++ % this.workers.length;
		const res = await this.callWorker(idx, {
			op: "hashPartition",
			file,
			offset,
			length
		}, void 0, onProgress);
		return new Uint8Array(res);
	}
	async processSlabsOrdered(slabCount, signal, buildPayload, onSlabReady) {
		if (!this.ensureStarted()) {
			for (let s = 0; s < slabCount; s++) {
				if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
				const { fallback } = buildPayload(s);
				const buf = await fallback();
				await onSlabReady(s, buf);
			}
			return;
		}
		const maxInFlight = Math.min(slabCount, this.workers.length * 2);
		const completed = /* @__PURE__ */ new Map();
		let nextDispatch = 0;
		let nextFlush = 0;
		let inFlight = 0;
		let firstError = null;
		await new Promise((resolve, reject) => {
			let flushing = false;
			const drainCompleted = async () => {
				if (flushing) return;
				flushing = true;
				try {
					while (completed.has(nextFlush)) {
						if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
						const buf = completed.get(nextFlush);
						completed.delete(nextFlush);
						await onSlabReady(nextFlush, buf);
						nextFlush++;
					}
					if (nextFlush >= slabCount && !firstError) {
						resolve();
						return;
					}
					pump();
				} catch (err) {
					if (!firstError) {
						firstError = err instanceof Error ? err : new Error(String(err));
						reject(firstError);
					}
				} finally {
					flushing = false;
				}
			};
			const pump = () => {
				if (firstError) return;
				if (signal?.aborted) {
					firstError = new DOMException("Cancelled", "AbortError");
					reject(firstError);
					return;
				}
				while (inFlight < maxInFlight && nextDispatch < slabCount) {
					const s = nextDispatch++;
					const wIdx = s % this.workers.length;
					const { payload } = buildPayload(s);
					inFlight++;
					this.callWorker(wIdx, payload).then((buf) => {
						inFlight--;
						completed.set(s, buf);
						drainCompleted();
					}).catch((err) => {
						inFlight--;
						if (!firstError) {
							firstError = err instanceof Error ? err : new Error(String(err));
							reject(firstError);
						}
					});
				}
			};
			if (slabCount === 0) resolve();
			else pump();
		});
	}
	async createShaSession() {
		if (!this.ensureStarted()) {
			const h = new Sha256Digest();
			return {
				async update(chunk) {
					h.update(new Uint8Array(chunk));
				},
				async digest() {
					return h.digest();
				}
			};
		}
		const workerIdx = this.workers.length - 1;
		const sessionId = this.nextSession++;
		await this.callWorker(workerIdx, {
			op: "shaInit",
			sessionId
		});
		return {
			update: async (chunk) => {
				await this.callWorker(workerIdx, {
					op: "shaUpdate",
					sessionId,
					chunk
				}, [chunk]);
			},
			digest: async () => {
				const res = await this.callWorker(workerIdx, {
					op: "shaDigest",
					sessionId
				});
				return new Uint8Array(res);
			}
		};
	}
	terminate() {
		for (const w of this.workers) w.terminate();
		this.workers = [];
		this.pending = [];
	}
};
async function processThreeDsRom(file, action, keys, options = {}) {
	const { trim = true, onProgress, signal } = options;
	const ncsdHeader = await readFileRange(file, 0, 512);
	if (!asciiEquals(ncsdHeader, 256, "NCSD")) throw new Error("Not a valid 3DS ROM (missing NCSD header).");
	const sectorsize = 512 * (1 << ncsdHeader[398]);
	const backupHeader = action === "encrypt" ? await readFileRange(file, 4488, 8) : /* @__PURE__ */ new Uint8Array(8);
	const partitions = [];
	let allAlreadyDecrypted = true;
	let maxEndSectors = 0;
	let totalWorkBytes = 0;
	for (let p = 0; p < 8; p++) {
		const partOff = readUint32LE(ncsdHeader, 288 + p * 8);
		const partLen = readUint32LE(ncsdHeader, 288 + p * 8 + 4);
		if (partOff <= 0) continue;
		if (partOff + partLen > maxEndSectors) maxEndSectors = partOff + partLen;
		const partBase = partOff * sectorsize;
		if (partBase + 512 > file.size) continue;
		const ncchHeader = await readFileRange(file, partBase, 512);
		if (!asciiEquals(ncchHeader, 256, "NCCH")) continue;
		const isNoCrypto = (ncchHeader[399] & 4) !== 0;
		if (!isNoCrypto) allAlreadyDecrypted = false;
		if (!(action === "decrypt" ? !isNoCrypto : isNoCrypto)) continue;
		const info = parsePartitionInfo(ncchHeader, partOff, partLen, sectorsize);
		partitions.push({
			index: p,
			info,
			header: ncchHeader
		});
		if (info.exhdrLen > 0) totalWorkBytes += 2048;
		if (info.exefsLen > 0) totalWorkBytes += info.exefsLen * sectorsize;
		if (info.romfsOff !== 0) totalWorkBytes += info.romfsLen * sectorsize;
	}
	if (action === "decrypt" && allAlreadyDecrypted) return { alreadyDecrypted: true };
	let processedBytes = 0;
	const patches = [];
	const report = (msg) => {
		const frac = totalWorkBytes > 0 ? Math.min(1, processedBytes / totalWorkBytes) : 1;
		onProgress?.({
			fraction: frac,
			message: msg
		});
	};
	for (const { index: p, info, header } of partitions) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const cryptoMethod = action === "decrypt" ? info.ncchFlags[3] : backupHeader[3];
		const fixedZeroKey = action === "decrypt" ? (info.ncchFlags[7] & 1) !== 0 : (backupHeader[7] & 1) !== 0;
		let normalKey2C = deriveNormalKey(keys, keys.keyX0x2C, info.keyY);
		let normalKey = deriveNormalKey(keys, keyXForCryptoMethod(keys, cryptoMethod), info.keyY);
		if (fixedZeroKey) {
			normalKey = 0n;
			normalKey2C = 0n;
		}
		if (p === 0) report(fixedZeroKey ? "Encryption Method: Zero Key" : `Encryption Method: ${cryptoMethodName(cryptoMethod)}`);
		if (info.exhdrLen > 0) {
			const pos = (info.partOffSectors + 1) * sectorsize;
			const cipher = new AesCtrStream(normalKey2C, info.plainIV);
			const raw = await readFileRange(file, pos, 2048);
			const out = await cipher.process(raw);
			patches.push({
				start: pos,
				end: pos + raw.length,
				data: out
			});
			processedBytes += raw.length;
			report(`Partition ${p}: ${action === "decrypt" ? "Decrypting" : "Encrypting"} ExHeader`);
		}
		if (info.exefsLen > 0) {
			const tablePos = (info.partOffSectors + info.exefsOff) * sectorsize;
			const tableRaw = await readFileRange(file, tablePos, sectorsize);
			const tableCipher = new AesCtrStream(normalKey2C, info.exefsIV);
			let plainTable;
			if (action === "decrypt") {
				plainTable = await tableCipher.process(tableRaw);
				patches.push({
					start: tablePos,
					end: tablePos + plainTable.length,
					data: plainTable
				});
			} else {
				plainTable = tableRaw;
				const encTable = await tableCipher.process(tableRaw);
				patches.push({
					start: tablePos,
					end: tablePos + encTable.length,
					data: encTable
				});
			}
			processedBytes += sectorsize;
			const bodyStart = (info.partOffSectors + info.exefsOff + 1) * sectorsize;
			const bodyTotal = (info.exefsLen - 1) * sectorsize;
			let codeRange = null;
			if (cryptoMethod === 1 || cryptoMethod === 10 || cryptoMethod === 11) for (let j = 0; j < 10; j++) {
				const entryOff = j * 16;
				let match = true;
				for (let k = 0; k < 8; k++) if (plainTable[entryOff + k] !== CODE_FILENAME[k]) {
					match = false;
					break;
				}
				if (match) {
					const codeFileOff = readUint32LE(plainTable, entryOff + 8);
					const codeFileLen = readUint32LE(plainTable, entryOff + 12);
					codeRange = {
						start: bodyStart + codeFileOff,
						len: codeFileLen,
						ctrOffset: Math.floor((codeFileOff + sectorsize) / 16)
					};
					break;
				}
			}
			const ctrOffset = Math.floor(sectorsize / 16);
			const bodyCipher = new AesCtrStream(normalKey2C, info.exefsIV + BigInt(ctrOffset) & MASK_128);
			const codeCipher = codeRange ? new AesCtrStream(normalKey, info.exefsIV + BigInt(codeRange.ctrOffset) & MASK_128) : null;
			const codeCipher2C = codeRange ? new AesCtrStream(normalKey2C, info.exefsIV + BigInt(codeRange.ctrOffset) & MASK_128) : null;
			const bodyBuffer = await readFileRange(file, bodyStart, bodyTotal);
			for (let off = 0; off < bodyBuffer.length; off += ONE_MB) {
				if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
				const chunk = bodyBuffer.subarray(off, Math.min(off + ONE_MB, bodyBuffer.length));
				if (action === "decrypt") {
					const dec = await bodyCipher.process(chunk);
					bodyBuffer.set(dec, off);
				} else {
					const enc = await bodyCipher.process(chunk);
					bodyBuffer.set(enc, off);
				}
				processedBytes += chunk.length;
				report(`Partition ${p} ExeFS: ${Math.round(processedBytes / ONE_MB)} MB`);
				await new Promise((r) => setTimeout(r, 0));
			}
			if (codeRange && codeCipher && codeCipher2C) {
				const relStart = codeRange.start - bodyStart;
				const codeSlice = bodyBuffer.subarray(relStart, relStart + codeRange.len);
				const step1 = await codeCipher2C.process(codeSlice);
				const step2 = await codeCipher.process(step1);
				bodyBuffer.set(step2, relStart);
			}
			patches.push({
				start: bodyStart,
				end: bodyStart + bodyBuffer.length,
				data: bodyBuffer
			});
		}
		if (info.romfsOff !== 0) {
			const romfsStart = (info.partOffSectors + info.romfsOff) * sectorsize;
			const romfsTotal = info.romfsLen * sectorsize;
			const romfsKey = p > 0 ? deriveNormalKey(keys, keys.keyX0x2C, info.keyY) : normalKey;
			const romfsKeyBytes = bigIntTo16Bytes(romfsKey);
			const slabCount = Math.ceil(romfsTotal / WORKER_SLAB_BYTES);
			const pool = new ThreeDsWorkerPool();
			try {
				await pool.processSlabsOrdered(slabCount, signal, (s) => {
					const off = s * WORKER_SLAB_BYTES;
					const take = Math.min(WORKER_SLAB_BYTES, romfsTotal - off);
					const ctrVal = info.romfsIV + BigInt(off >>> 4) & MASK_128;
					const counterBytes = bigIntTo16Bytes(ctrVal);
					return {
						payload: {
							op: "aesCtrSlab",
							file,
							offset: romfsStart + off,
							length: take,
							keyBytes: romfsKeyBytes,
							counterBytes
						},
						fallback: async () => {
							const raw = await readFileRange(file, romfsStart + off, take);
							return toArrayBufferSlice(await new AesCtrStream(romfsKey, ctrVal).process(raw));
						}
					};
				}, (s, buf) => {
					const off = s * WORKER_SLAB_BYTES;
					const len = buf.byteLength;
					patches.push({
						start: romfsStart + off,
						end: romfsStart + off + len,
						data: new Blob([buf])
					});
					processedBytes += len;
					report(`Partition ${p} RomFS: ${Math.round((off + len) / ONE_MB)} / ${Math.ceil(romfsTotal / ONE_MB)} MB`);
				});
			} finally {
				pool.terminate();
			}
		}
		const patchedFlags = header.slice(392, 400);
		if (action === "decrypt") {
			patchedFlags[3] = 0;
			patchedFlags[7] = patchedFlags[7] & 222 | 4;
		} else {
			patchedFlags[3] = p > 0 ? 0 : cryptoMethod;
			patchedFlags[7] = patchedFlags[7] & 218 | 33 & backupHeader[7];
		}
		patches.push({
			start: info.partBase + 392,
			end: info.partBase + 400,
			data: patchedFlags
		});
	}
	let outputLength = file.size;
	let trimmedBytes = 0;
	if (action === "decrypt" && trim && maxEndSectors > 0) {
		const usedSize = maxEndSectors * sectorsize;
		if (usedSize > 0 && usedSize < file.size) {
			trimmedBytes = file.size - usedSize;
			outputLength = usedSize;
		}
	}
	onProgress?.({
		fraction: 1,
		message: "Building output file..."
	});
	const outputBlob = buildPatchedBlob(file, outputLength, patches);
	const dot = file.name.lastIndexOf(".");
	return {
		alreadyDecrypted: false,
		outputBlob,
		outputName: `${dot === -1 ? file.name : file.name.slice(0, dot)}-${action === "decrypt" ? "decrypted" : "encrypted"}.3ds`,
		trimmedBytes
	};
}
var AES_INV_SBOX = /* @__PURE__ */ new Uint8Array(256);
for (let i = 0; i < 256; i++) AES_INV_SBOX[AES_SBOX[i]] = i;
function gfMul$1(a, b) {
	let res = 0;
	let aa = a;
	let bb = b;
	for (let i = 0; i < 8; i++) {
		if (bb & 1) res ^= aa;
		const hi = aa & 128;
		aa = aa << 1 & 255;
		if (hi) aa ^= 27;
		bb >>= 1;
	}
	return res;
}
function aesDecryptBlock(rk, inp, inpOff, out, outOff) {
	const s = /* @__PURE__ */ new Uint8Array(16);
	for (let i = 0; i < 16; i++) s[i] = inp[inpOff + i] ^ rk[160 + i];
	for (let round = 9; round >= 0; round--) {
		let t = s[13];
		s[13] = s[9];
		s[9] = s[5];
		s[5] = s[1];
		s[1] = t;
		t = s[2];
		s[2] = s[10];
		s[10] = t;
		t = s[6];
		s[6] = s[14];
		s[14] = t;
		t = s[3];
		s[3] = s[7];
		s[7] = s[11];
		s[11] = s[15];
		s[15] = t;
		for (let i = 0; i < 16; i++) s[i] = AES_INV_SBOX[s[i]];
		const rOff = round * 16;
		for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];
		if (round > 0) for (let c = 0; c < 16; c += 4) {
			const s0 = s[c], s1 = s[c + 1], s2 = s[c + 2], s3 = s[c + 3];
			s[c] = gfMul$1(14, s0) ^ gfMul$1(11, s1) ^ gfMul$1(13, s2) ^ gfMul$1(9, s3);
			s[c + 1] = gfMul$1(9, s0) ^ gfMul$1(14, s1) ^ gfMul$1(11, s2) ^ gfMul$1(13, s3);
			s[c + 2] = gfMul$1(13, s0) ^ gfMul$1(9, s1) ^ gfMul$1(14, s2) ^ gfMul$1(11, s3);
			s[c + 3] = gfMul$1(11, s0) ^ gfMul$1(13, s1) ^ gfMul$1(9, s2) ^ gfMul$1(14, s3);
		}
	}
	out.set(s, outOff);
}
var AesCbcDecryptStream = class {
	rk;
	prevBlock;
	constructor(keyBytes, iv) {
		this.rk = expandAes128Key$1(keyBytes);
		this.prevBlock = iv.slice(0, 16);
	}
	process(data) {
		const usable = data.length - data.length % 16;
		const out = new Uint8Array(data.length);
		const dec = /* @__PURE__ */ new Uint8Array(16);
		for (let off = 0; off < usable; off += 16) {
			aesDecryptBlock(this.rk, data, off, dec, 0);
			for (let i = 0; i < 16; i++) {
				out[off + i] = dec[i] ^ this.prevBlock[i];
				this.prevBlock[i] = data[off + i];
			}
		}
		if (usable < data.length) out.set(data.subarray(usable), usable);
		return out;
	}
};
function alignUp64(n) {
	return Math.ceil(n / 64) * 64;
}
function getSigBlockSize(sigType) {
	switch (sigType) {
		case 65536:
		case 65539: return 576;
		case 65537:
		case 65540: return 320;
		case 65538:
		case 65541: return 128;
		default: return 320;
	}
}
function readUint16BE(bytes, offset) {
	return (bytes[offset] << 8 | bytes[offset + 1]) >>> 0;
}
function readUint32BE(bytes, offset) {
	return (bytes[offset] << 24 | bytes[offset + 1] << 16 | bytes[offset + 2] << 8 | bytes[offset + 3]) >>> 0;
}
function readUint64BE(bytes, offset) {
	let v = 0n;
	for (let i = 0; i < 8; i++) v = v << 8n | BigInt(bytes[offset + i]);
	return v;
}
function readUint64LE(bytes, offset) {
	let v = 0n;
	for (let i = 7; i >= 0; i--) v = v << 8n | BigInt(bytes[offset + i]);
	return v;
}
function writeUint16BE(buf, off, val) {
	buf[off] = val >>> 8 & 255;
	buf[off + 1] = val & 255;
}
function writeUint32BE$1(buf, off, val) {
	buf[off] = val >>> 24 & 255;
	buf[off + 1] = val >>> 16 & 255;
	buf[off + 2] = val >>> 8 & 255;
	buf[off + 3] = val & 255;
}
function writeUint64BE$1(buf, off, val) {
	let v = val;
	for (let i = 7; i >= 0; i--) {
		buf[off + i] = Number(v & 255n);
		v >>= 8n;
	}
}
function writeUint16LE(buf, off, val) {
	buf[off] = val & 255;
	buf[off + 1] = val >>> 8 & 255;
}
function writeUint32LE(buf, off, val) {
	buf[off] = val & 255;
	buf[off + 1] = val >>> 8 & 255;
	buf[off + 2] = val >>> 16 & 255;
	buf[off + 3] = val >>> 24 & 255;
}
function writeUint64LE(buf, off, val) {
	let v = val;
	for (let i = 0; i < 8; i++) {
		buf[off + i] = Number(v & 255n);
		v >>= 8n;
	}
}
function writeAscii(buf, off, str) {
	for (let i = 0; i < str.length; i++) buf[off + i] = str.charCodeAt(i);
}
function sha256Sync(data) {
	const h = new Sha256Digest();
	h.update(data);
	return h.digest();
}
function buildCiaCertChain() {
	const cert = /* @__PURE__ */ new Uint8Array(2560);
	writeUint32BE$1(cert, 0, 65539);
	writeAscii(cert, 576, "Root");
	writeUint32BE$1(cert, 640, 1);
	writeAscii(cert, 644, "CA00000003");
	writeUint32BE$1(cert, 1024, 65540);
	writeAscii(cert, 1344, "Root-CA00000003");
	writeUint32BE$1(cert, 1408, 1);
	writeAscii(cert, 1412, "XS0000000c");
	writeUint32BE$1(cert, 1792, 65540);
	writeAscii(cert, 2112, "Root-CA00000003");
	writeUint32BE$1(cert, 2176, 1);
	writeAscii(cert, 2180, "CP0000000b");
	return cert;
}
function buildCiaTicket(titleIdBigEndian, contentCount) {
	const ticket = /* @__PURE__ */ new Uint8Array(848);
	writeUint32BE$1(ticket, 0, 65540);
	writeAscii(ticket, 320, "Root-CA00000003-XS0000000c");
	ticket[444] = 1;
	ticket.set(titleIdBigEndian, 476);
	ticket[497] = 0;
	writeUint32BE$1(ticket, 716, 65556);
	writeUint32BE$1(ticket, 720, 172);
	writeUint32BE$1(ticket, 724, 20);
	writeUint32BE$1(ticket, 728, 65556);
	writeUint32BE$1(ticket, 736, 40);
	writeUint32BE$1(ticket, 740, 1);
	writeUint32BE$1(ticket, 744, 132);
	writeUint32BE$1(ticket, 752, 196608);
	const maskBytes = Math.min(32, Math.ceil(Math.max(1, contentCount) / 8));
	for (let i = 0; i < contentCount; i++) {
		const byteIdx = 784 + (i >> 3);
		if (byteIdx < ticket.length && i >> 3 < maskBytes) ticket[byteIdx] |= 128 >> (i & 7);
	}
	return ticket;
}
function toArrayBufferSlice(bytes) {
	return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}
async function convert3dsToCia(file, keys, options = {}) {
	const { onProgress, signal } = options;
	const ncsdHeader = await readFileRange(file, 0, 512);
	if (!asciiEquals(ncsdHeader, 256, "NCSD")) throw new Error("Not a valid 3DS ROM (missing NCSD header).");
	const sectorsize = 512 * (1 << ncsdHeader[398]);
	const selectedParts = [];
	let totalWorkBytes = 0;
	for (let p = 0; p < 6; p++) {
		const partOff = readUint32LE(ncsdHeader, 288 + p * 8);
		const partLen = readUint32LE(ncsdHeader, 288 + p * 8 + 4);
		if (partOff <= 0 || partLen <= 0) continue;
		const partBase = partOff * sectorsize;
		if (partBase + 512 > file.size) continue;
		const ncchHeader = await readFileRange(file, partBase, 512);
		if (!asciiEquals(ncchHeader, 256, "NCCH")) continue;
		const isNoCrypto = (ncchHeader[399] & 4) !== 0;
		if (!isNoCrypto && !keys) throw new Error("Encrypted .3ds ROM requires 3dskeys.txt to convert to .cia (already-decrypted .3ds files convert without keys).");
		const info = parsePartitionInfo(ncchHeader, partOff, partLen, sectorsize);
		const sizeBytes = Math.min(partLen * sectorsize, Math.max(0, file.size - partBase));
		selectedParts.push({
			index: p,
			info,
			header: ncchHeader,
			isNoCrypto,
			sizeBytes
		});
		totalWorkBytes += sizeBytes;
	}
	if (selectedParts.length === 0) throw new Error("No valid NCCH partitions found in .3ds ROM.");
	const mainTitleIdLE = selectedParts[0].header.subarray(264, 272);
	const titleIdBE = /* @__PURE__ */ new Uint8Array(8);
	for (let i = 0; i < 8; i++) titleIdBE[i] = mainTitleIdLE[7 - i];
	const contentParts = [];
	const chunkRecords = [];
	let saveDataSize = 0;
	let metaDependencies = null;
	let metaCoreVersion = 2;
	let metaIcon = null;
	let processedBytes = 0;
	const report = (msg) => {
		const frac = totalWorkBytes > 0 ? Math.min(1, processedBytes / totalWorkBytes) : 1;
		onProgress?.({
			fraction: frac,
			message: msg
		});
	};
	const pool = new ThreeDsWorkerPool();
	try {
		for (const part of selectedParts) {
			if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
			const { index: p, info, header, isNoCrypto, sizeBytes } = part;
			if (isNoCrypto) {
				if (p === 0 && info.exhdrLen > 0) {
					const exhdr = await readFileRange(file, (info.partOffSectors + 1) * sectorsize, 2048);
					if (exhdr.length >= 456) {
						metaDependencies = exhdr.slice(64, 448);
						saveDataSize = readUint32LE(exhdr, 448);
						const cv = exhdr.length >= 1020 ? readUint32LE(exhdr, 1016) : 0;
						if (cv !== 0) metaCoreVersion = cv;
					}
				}
				if (p === 0 && info.exefsLen > 0) {
					const table = await readFileRange(file, (info.partOffSectors + info.exefsOff) * sectorsize, sectorsize);
					for (let j = 0; j < 10; j++) {
						const eOff = j * 16;
						let isIcon = true;
						for (let k = 0; k < 8; k++) if (table[eOff + k] !== ICON_FILENAME[k]) {
							isIcon = false;
							break;
						}
						if (isIcon) {
							const iconOff = readUint32LE(table, eOff + 8);
							if (readUint32LE(table, eOff + 12) === 14016) metaIcon = await readFileRange(file, (info.partOffSectors + info.exefsOff + 1) * sectorsize + iconOff, 14016);
							break;
						}
					}
				}
				const baseDone = processedBytes;
				report(`Partition ${p}: Hashing (${Math.ceil(sizeBytes / ONE_MB)} MB)...`);
				const sha256 = await pool.hashPartition(file, info.partBase, sizeBytes, (frac) => {
					processedBytes = baseDone + Math.round(frac * sizeBytes);
					report(`Partition ${p}: Hashing (${Math.round(frac * sizeBytes / ONE_MB)} / ${Math.ceil(sizeBytes / ONE_MB)} MB)`);
				});
				processedBytes = baseDone + sizeBytes;
				contentParts.push(file.slice(info.partBase, info.partBase + sizeBytes));
				chunkRecords.push({
					contentId: p,
					contentIndex: p,
					size: BigInt(sizeBytes),
					sha256
				});
			} else {
				const k = keys;
				const cryptoMethod = info.ncchFlags[3];
				const fixedZeroKey = (info.ncchFlags[7] & 1) !== 0;
				let normalKey2C = deriveNormalKey(k, k.keyX0x2C, info.keyY);
				let normalKey = deriveNormalKey(k, keyXForCryptoMethod(k, cryptoMethod), info.keyY);
				if (fixedZeroKey) {
					normalKey = 0n;
					normalKey2C = 0n;
				}
				const decHeader = header.slice();
				decHeader[395] = 0;
				decHeader[399] = decHeader[399] & 222 | 4;
				const decPatches = [{
					relStart: 0,
					relEnd: decHeader.length,
					data: decHeader
				}];
				if (info.exhdrLen > 0) {
					const relPos = sectorsize;
					const raw = await readFileRange(file, info.partBase + relPos, 2048);
					const out = await new AesCtrStream(normalKey2C, info.plainIV).process(raw);
					decPatches.push({
						relStart: relPos,
						relEnd: relPos + out.length,
						data: out
					});
					if (p === 0 && out.length >= 456) {
						metaDependencies = out.slice(64, 448);
						saveDataSize = readUint32LE(out, 448);
						const cv = out.length >= 1020 ? readUint32LE(out, 1016) : 0;
						if (cv !== 0) metaCoreVersion = cv;
					}
					report(`Partition ${p}: Decrypting ExHeader`);
				}
				if (info.exefsLen > 0) {
					const tableRelPos = info.exefsOff * sectorsize;
					const tableRaw = await readFileRange(file, info.partBase + tableRelPos, sectorsize);
					const plainTable = await new AesCtrStream(normalKey2C, info.exefsIV).process(tableRaw);
					decPatches.push({
						relStart: tableRelPos,
						relEnd: tableRelPos + plainTable.length,
						data: plainTable
					});
					const bodyRelStart = (info.exefsOff + 1) * sectorsize;
					const bodyTotal = Math.max(0, (info.exefsLen - 1) * sectorsize);
					let codeRange = null;
					let iconRange = null;
					for (let j = 0; j < 10; j++) {
						const eOff = j * 16;
						let matchCode = true;
						let matchIcon = true;
						for (let col = 0; col < 8; col++) {
							if (plainTable[eOff + col] !== CODE_FILENAME[col]) matchCode = false;
							if (plainTable[eOff + col] !== ICON_FILENAME[col]) matchIcon = false;
						}
						if (matchCode && (cryptoMethod === 1 || cryptoMethod === 10 || cryptoMethod === 11)) {
							const cOff = readUint32LE(plainTable, eOff + 8);
							codeRange = {
								relOff: cOff,
								len: readUint32LE(plainTable, eOff + 12),
								ctrOffset: Math.floor((cOff + sectorsize) / 16)
							};
						} else if (matchIcon && p === 0) {
							const iOff = readUint32LE(plainTable, eOff + 8);
							const iLen = readUint32LE(plainTable, eOff + 12);
							if (iLen === 14016) iconRange = {
								relOff: iOff,
								len: iLen
							};
						}
					}
					const ctrOffset = Math.floor(sectorsize / 16);
					const bodyCipher = new AesCtrStream(normalKey2C, info.exefsIV + BigInt(ctrOffset) & MASK_128);
					const bodyBuf = await readFileRange(file, info.partBase + bodyRelStart, bodyTotal);
					const decBody = await bodyCipher.process(bodyBuf);
					bodyBuf.set(decBody);
					if (codeRange) {
						const codeSlice = bodyBuf.subarray(codeRange.relOff, codeRange.relOff + codeRange.len);
						const step1 = await new AesCtrStream(normalKey2C, info.exefsIV + BigInt(codeRange.ctrOffset) & MASK_128).process(codeSlice);
						const step2 = await new AesCtrStream(normalKey, info.exefsIV + BigInt(codeRange.ctrOffset) & MASK_128).process(step1);
						bodyBuf.set(step2, codeRange.relOff);
					}
					if (iconRange && iconRange.relOff + iconRange.len <= bodyBuf.length) metaIcon = bodyBuf.slice(iconRange.relOff, iconRange.relOff + iconRange.len);
					decPatches.push({
						relStart: bodyRelStart,
						relEnd: bodyRelStart + bodyBuf.length,
						data: bodyBuf
					});
					report(`Partition ${p}: Decrypting ExeFS`);
				}
				const sha = await pool.createShaSession();
				decPatches.sort((a, b) => a.relStart - b.relStart);
				const romfsRelStart = info.romfsOff !== 0 ? info.romfsOff * sectorsize : sizeBytes;
				let cursor = 0;
				for (const patch of decPatches) {
					if (patch.relStart >= romfsRelStart) break;
					if (patch.relStart > cursor) {
						const gap = await readFileRange(file, info.partBase + cursor, Math.min(patch.relStart, romfsRelStart) - cursor);
						contentParts.push(file.slice(info.partBase + cursor, info.partBase + cursor + gap.length));
						processedBytes += gap.length;
						await sha.update(toArrayBufferSlice(gap));
					}
					const copyBuf = toArrayBufferSlice(patch.data);
					contentParts.push(new Blob([copyBuf]));
					processedBytes += patch.data.length;
					await sha.update(copyBuf);
					cursor = patch.relEnd;
				}
				if (cursor < romfsRelStart) {
					const gapLen = romfsRelStart - cursor;
					const gap = await readFileRange(file, info.partBase + cursor, gapLen);
					contentParts.push(file.slice(info.partBase + cursor, info.partBase + cursor + gap.length));
					processedBytes += gap.length;
					await sha.update(toArrayBufferSlice(gap));
					cursor = romfsRelStart;
				}
				if (info.romfsOff !== 0 && cursor < sizeBytes) {
					const romfsTotal = Math.min(info.romfsLen * sectorsize, sizeBytes - cursor);
					const romfsKey = p > 0 ? deriveNormalKey(k, k.keyX0x2C, info.keyY) : normalKey;
					const romfsKeyBytes = bigIntTo16Bytes(romfsKey);
					const romfsStartAbs = info.partBase + cursor;
					const slabCount = Math.ceil(romfsTotal / WORKER_SLAB_BYTES);
					await pool.processSlabsOrdered(slabCount, signal, (s) => {
						const off = s * WORKER_SLAB_BYTES;
						const take = Math.min(WORKER_SLAB_BYTES, romfsTotal - off);
						const ctrVal = info.romfsIV + BigInt(off >>> 4) & MASK_128;
						return {
							payload: {
								op: "aesCtrSlab",
								file,
								offset: romfsStartAbs + off,
								length: take,
								keyBytes: romfsKeyBytes,
								counterBytes: bigIntTo16Bytes(ctrVal)
							},
							fallback: async () => {
								const raw = await readFileRange(file, romfsStartAbs + off, take);
								return toArrayBufferSlice(await new AesCtrStream(romfsKey, ctrVal).process(raw));
							}
						};
					}, async (s, buf) => {
						const len = buf.byteLength;
						const off = s * WORKER_SLAB_BYTES;
						contentParts.push(new Blob([buf]));
						await sha.update(buf);
						processedBytes += len;
						report(`Partition ${p}: RomFS (${Math.round((off + len) / ONE_MB)} / ${Math.ceil(romfsTotal / ONE_MB)} MB)`);
					});
					cursor += romfsTotal;
				}
				if (cursor < sizeBytes) {
					const tailLen = sizeBytes - cursor;
					const tail = await readFileRange(file, info.partBase + cursor, tailLen);
					contentParts.push(file.slice(info.partBase + cursor, info.partBase + cursor + tail.length));
					processedBytes += tail.length;
					await sha.update(toArrayBufferSlice(tail));
				}
				chunkRecords.push({
					contentId: p,
					contentIndex: p,
					size: BigInt(sizeBytes),
					sha256: await sha.digest()
				});
			}
		}
	} finally {
		pool.terminate();
	}
	onProgress?.({
		fraction: 1,
		message: "Assembling .CIA container..."
	});
	const contentCount = chunkRecords.length;
	const totalContentSize = chunkRecords.reduce((acc, r) => acc + r.size, 0n);
	const tmdSize = 2820 + contentCount * 48;
	const tmd = new Uint8Array(tmdSize);
	writeUint32BE$1(tmd, 0, 65540);
	writeAscii(tmd, 320, "Root-CA00000003-CP0000000b");
	tmd[384] = 1;
	tmd.set(titleIdBE, 396);
	writeUint32BE$1(tmd, 404, 64);
	writeUint32LE(tmd, 410, saveDataSize);
	writeUint16BE(tmd, 476, 0);
	writeUint16BE(tmd, 478, contentCount);
	for (let i = 0; i < contentCount; i++) {
		const rec = chunkRecords[i];
		const base = 2820 + i * 48;
		writeUint32BE$1(tmd, base, rec.contentId);
		writeUint16BE(tmd, base + 4, rec.contentIndex);
		writeUint16BE(tmd, base + 6, 0);
		writeUint64BE$1(tmd, base + 8, rec.size);
		tmd.set(rec.sha256, base + 16);
	}
	const chunkRecordsHash = sha256Sync(tmd.subarray(2820));
	writeUint16BE(tmd, 516, 0);
	writeUint16BE(tmd, 518, contentCount);
	tmd.set(chunkRecordsHash, 520);
	const infoRecordsHash = sha256Sync(tmd.subarray(516, 2820));
	tmd.set(infoRecordsHash, 484);
	const certChain = buildCiaCertChain();
	const ticket = buildCiaTicket(titleIdBE, contentCount);
	let meta = null;
	if (metaDependencies || metaIcon) {
		meta = /* @__PURE__ */ new Uint8Array(15040);
		if (metaDependencies) meta.set(metaDependencies, 0);
		writeUint32LE(meta, 768, metaCoreVersion);
		if (metaIcon) meta.set(metaIcon, 1024);
	}
	const header = /* @__PURE__ */ new Uint8Array(8224);
	writeUint32LE(header, 0, 8224);
	writeUint16LE(header, 4, 0);
	writeUint16LE(header, 6, 0);
	writeUint32LE(header, 8, certChain.length);
	writeUint32LE(header, 12, ticket.length);
	writeUint32LE(header, 16, tmd.length);
	writeUint32LE(header, 20, meta ? meta.length : 0);
	writeUint64LE(header, 24, totalContentSize);
	for (const rec of chunkRecords) {
		const idx = rec.contentIndex;
		header[32 + (idx >> 3)] |= 128 >> (idx & 7);
	}
	const ciaParts = [];
	const pushAligned = (bytes) => {
		ciaParts.push(toArrayBufferSlice(bytes));
		const pad = alignUp64(bytes.length) - bytes.length;
		if (pad > 0) ciaParts.push(toArrayBufferSlice(new Uint8Array(pad)));
	};
	pushAligned(header);
	pushAligned(certChain);
	pushAligned(ticket);
	pushAligned(tmd);
	for (const part of contentParts) ciaParts.push(part);
	const modContent = Number(totalContentSize % 64n);
	if (modContent !== 0) ciaParts.push(toArrayBufferSlice(new Uint8Array(64 - modContent)));
	if (meta) ciaParts.push(toArrayBufferSlice(meta));
	const outputBlob = new Blob(ciaParts, { type: "application/octet-stream" });
	const dot = file.name.lastIndexOf(".");
	return {
		alreadyDecrypted: false,
		outputBlob,
		outputName: `${dot === -1 ? file.name : file.name.slice(0, dot)}.cia`
	};
}
async function convertCiaTo3ds(file, keys, options = {}) {
	const { onProgress, signal } = options;
	if (file.size < 8224) throw new Error("Not a valid .cia file (file too small).");
	const headCheck = await readFileRange(file, 0, 512);
	if (asciiEquals(headCheck, 256, "NCSD")) throw new Error("This file is already a .3ds (NCSD) ROM.");
	const headerSize = readUint32LE(headCheck, 0);
	if (headerSize < 32 || headerSize > 16384) throw new Error("Not a valid .cia file (invalid header size).");
	const certSize = readUint32LE(headCheck, 8);
	const ticketSize = readUint32LE(headCheck, 12);
	const tmdSize = readUint32LE(headCheck, 16);
	const ticketOff = alignUp64(alignUp64(headerSize) + certSize);
	const tmdOff = alignUp64(ticketOff + ticketSize);
	const contentOff = alignUp64(tmdOff + tmdSize);
	const ticket = await readFileRange(file, ticketOff, ticketSize);
	const tmd = await readFileRange(file, tmdOff, tmdSize);
	const tmdBody = tmd.length >= 4 ? getSigBlockSize(readUint32BE(tmd, 0)) : 320;
	const chunkRecordsStart = tmdBody + 2500;
	if (tmd.length < chunkRecordsStart) throw new Error("Not a valid .cia file (truncated TMD).");
	const titleIdBE = tmd.subarray(tmdBody + 76, tmdBody + 84);
	if (titleIdBE[0] === 0 && titleIdBE[1] === 4 && titleIdBE[2] === 128) throw new Error("DSiWare/TWL .cia titles use NDS SRL binaries rather than 3DS NCCH partitions and cannot be converted to .3ds.");
	const contentCount = readUint16BE(tmd, tmdBody + 158);
	if (contentCount === 0 || chunkRecordsStart + contentCount * 48 > tmd.length) throw new Error("Not a valid .cia file (invalid TMD content records).");
	const chunks = [];
	let cursor = contentOff;
	const usedSlots = /* @__PURE__ */ new Set();
	for (let i = 0; i < contentCount; i++) {
		const base = chunkRecordsStart + i * 48;
		const contentId = readUint32BE(tmd, base);
		const contentIndex = readUint16BE(tmd, base + 4);
		const contentType = readUint16BE(tmd, base + 6);
		const size = Number(readUint64BE(tmd, base + 8));
		let slot = contentIndex < 8 && !usedSlots.has(contentIndex) ? contentIndex : -1;
		if (slot === -1) {
			for (let s = 0; s < 8; s++) if (!usedSlots.has(s)) {
				slot = s;
				break;
			}
		}
		if (slot !== -1 && size > 0 && cursor + size <= file.size) {
			usedSlots.add(slot);
			chunks.push({
				contentId,
				contentIndex,
				contentType,
				size,
				offset: cursor,
				slot
			});
		}
		cursor += alignUp64(size);
	}
	if (chunks.length === 0) throw new Error("No NCCH content partitions found inside this .cia file.");
	const tikBody = ticket.length >= 4 ? getSigBlockSize(readUint32BE(ticket, 0)) : 320;
	const commonKeyIdx = ticket.length > tikBody + 177 ? ticket[tikBody + 177] : 0;
	const encTitleKey = ticket.subarray(tikBody + 127, tikBody + 143);
	const ticketTitleId = ticket.subarray(tikBody + 156, tikBody + 164);
	const hasCbcFlagged = chunks.some((c) => (c.contentType & 1) !== 0);
	let decryptedTitleKey = null;
	let forceUnencrypted = false;
	if (hasCbcFlagged) {
		const probeChunk = chunks[0];
		const probeRaw512 = await readFileRange(file, probeChunk.offset, Math.min(512, probeChunk.size));
		if (asciiEquals(probeRaw512, 256, "NCCH")) forceUnencrypted = true;
		else {
			const candidateCommonNormalKeys = [];
			const explicitN = keys?.commonNormalKeys?.[commonKeyIdx];
			if (explicitN !== void 0) candidateCommonNormalKeys.push(explicitN);
			const rawCommon = keys?.commonKeys?.[commonKeyIdx];
			if (keys?.keyX0x3D !== void 0 && rawCommon !== void 0) candidateCommonNormalKeys.push(deriveNormalKey(keys, keys.keyX0x3D, rawCommon));
			if (rawCommon !== void 0) candidateCommonNormalKeys.push(rawCommon);
			if (candidateCommonNormalKeys.length === 0) throw new Error(`This .cia content is encrypted (Common Key ${commonKeyIdx}). Load an aes_keys.txt / 3dskeys.txt file with commonKey${commonKeyIdx} (and slot0x3DKeyX) or common${commonKeyIdx}N, or use a decrypted .cia.`);
			const titleIv = /* @__PURE__ */ new Uint8Array(16);
			titleIv.set(ticketTitleId.length === 8 ? ticketTitleId : titleIdBE, 0);
			const chunkIv = /* @__PURE__ */ new Uint8Array(16);
			writeUint16BE(chunkIv, 0, probeChunk.contentIndex);
			for (const candCommon of candidateCommonNormalKeys) {
				const tk = new AesCbcDecryptStream(bigIntTo16Bytes(candCommon), titleIv).process(encTitleKey);
				if (asciiEquals(new AesCbcDecryptStream(tk, chunkIv).process(probeRaw512), 256, "NCCH")) {
					decryptedTitleKey = tk;
					break;
				}
			}
			if (!decryptedTitleKey) {
				if (rawCommon !== void 0 && keys?.keyX0x3D === void 0 && explicitN === void 0) throw new Error(`This .cia is encrypted (Common Key ${commonKeyIdx}), and your keys file contains commonKey${commonKeyIdx} (KeyY) without slot0x3DKeyX or common${commonKeyIdx}N. Add slot0x3DKeyX=... (or common${commonKeyIdx}N=...) to your keys file, or use a decrypted .cia.`);
				throw new Error(`Failed to decrypt Content ${probeChunk.contentIndex} in .cia (Common Key ${commonKeyIdx} did not yield a valid NCCH partition).`);
			}
		}
	}
	const sectorSize = 512;
	const ncsdPrefixSize = 16384;
	let currentSector = ncsdPrefixSize / sectorSize;
	const ncsdPrefix = new Uint8Array(ncsdPrefixSize);
	ncsdPrefix.fill(255, 768, ncsdPrefixSize);
	writeAscii(ncsdPrefix, 256, "NCSD");
	ncsdPrefix[396] = 1;
	ncsdPrefix[397] = 1;
	writeUint32LE(ncsdPrefix, 512, 0xffffffff);
	const outputParts = [toArrayBufferSlice(ncsdPrefix)];
	const totalBytes = chunks.reduce((s, c) => s + c.size, 0);
	let processedBytes = 0;
	let mainNcchHeader = null;
	const pool = new ThreeDsWorkerPool();
	try {
		for (const chunk of chunks) {
			if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
			const isEncryptedCia = !forceUnencrypted && (chunk.contentType & 1) !== 0;
			let first512;
			if (isEncryptedCia && decryptedTitleKey) {
				const iv = /* @__PURE__ */ new Uint8Array(16);
				writeUint16BE(iv, 0, chunk.contentIndex);
				const raw512 = await readFileRange(file, chunk.offset, Math.min(512, chunk.size));
				first512 = new AesCbcDecryptStream(decryptedTitleKey, iv).process(raw512);
			} else first512 = await readFileRange(file, chunk.offset, Math.min(512, chunk.size));
			if (!asciiEquals(first512, 256, "NCCH")) throw new Error(`Content ${chunk.contentIndex} in .cia is not a standard NCCH partition.`);
			if (!mainNcchHeader || chunk.slot === 0) mainNcchHeader = first512.slice();
			const paddedSize = Math.ceil(chunk.size / sectorSize) * sectorSize;
			const lenSectors = paddedSize / sectorSize;
			writeUint32LE(ncsdPrefix, 288 + chunk.slot * 8, currentSector);
			writeUint32LE(ncsdPrefix, 288 + chunk.slot * 8 + 4, lenSectors);
			ncsdPrefix.set(first512.subarray(264, 272), 400 + chunk.slot * 8);
			if (chunk.slot === 0) ncsdPrefix.set(first512.subarray(264, 272), 264);
			if (!isEncryptedCia) {
				outputParts.push(file.slice(chunk.offset, chunk.offset + chunk.size));
				processedBytes += chunk.size;
				onProgress?.({
					fraction: totalBytes > 0 ? Math.min(1, processedBytes / totalBytes) : 1,
					message: `Copying partition ${chunk.slot} (${Math.round(chunk.size / ONE_MB)} MB)`
				});
			} else {
				const initialIv = /* @__PURE__ */ new Uint8Array(16);
				writeUint16BE(initialIv, 0, chunk.contentIndex);
				const slabCount = Math.ceil(chunk.size / WORKER_SLAB_BYTES);
				const slabIvs = [initialIv];
				for (let s = 1; s < slabCount; s++) {
					const prevEnd = chunk.offset + s * WORKER_SLAB_BYTES;
					slabIvs.push(await readFileRange(file, prevEnd - 16, 16));
				}
				const keyBytes = decryptedTitleKey;
				await pool.processSlabsOrdered(slabCount, signal, (s) => {
					const off = s * WORKER_SLAB_BYTES;
					const take = Math.min(WORKER_SLAB_BYTES, chunk.size - off);
					const ivBytes = slabIvs[s];
					return {
						payload: {
							op: "aesCbcSlab",
							file,
							offset: chunk.offset + off,
							length: take,
							keyBytes,
							ivBytes
						},
						fallback: async () => {
							const raw = await readFileRange(file, chunk.offset + off, take);
							return toArrayBufferSlice(new AesCbcDecryptStream(keyBytes, ivBytes).process(raw));
						}
					};
				}, (s, buf) => {
					const off = s * WORKER_SLAB_BYTES;
					const len = buf.byteLength;
					outputParts.push(new Blob([buf]));
					processedBytes += len;
					onProgress?.({
						fraction: totalBytes > 0 ? Math.min(1, processedBytes / totalBytes) : 1,
						message: `Decrypting CIA partition ${chunk.slot}: ${Math.round((off + len) / ONE_MB)} / ${Math.ceil(chunk.size / ONE_MB)} MB`
					});
				});
			}
			const pad = paddedSize - chunk.size;
			if (pad > 0) outputParts.push(toArrayBufferSlice(new Uint8Array(pad)));
			currentSector += lenSectors;
		}
	} finally {
		pool.terminate();
	}
	writeUint32LE(ncsdPrefix, 260, currentSector);
	if (mainNcchHeader) {
		ncsdPrefix.set(mainNcchHeader, 4096);
		if (readUint64LE(ncsdPrefix, 264) === 0n) ncsdPrefix.set(mainNcchHeader.subarray(264, 272), 264);
	}
	outputParts[0] = toArrayBufferSlice(ncsdPrefix);
	onProgress?.({
		fraction: 1,
		message: "Assembling .3DS image..."
	});
	const outputBlob = new Blob(outputParts, { type: "application/octet-stream" });
	const dot = file.name.lastIndexOf(".");
	return {
		alreadyDecrypted: false,
		outputBlob,
		outputName: `${dot === -1 ? file.name : file.name.slice(0, dot)}.3ds`
	};
}
// src/tabs/ThreeDsTab.tsx
function isThreeDsOrCia(filename) {
	const lower = filename.toLowerCase();
	return lower.endsWith(".3ds") || lower.endsWith(".cia");
}
function isCiaFile(filename) {
	return filename.toLowerCase().endsWith(".cia");
}
function is3dsFile(filename) {
	return filename.toLowerCase().endsWith(".3ds");
}
function outputNameForAction(inputName, action) {
	const stem = getStem(inputName);
	switch (action) {
		case "toCia": return `${stem}.cia`;
		case "to3ds": return `${stem}.3ds`;
		case "decrypt": return `${stem}_decrypted.3ds`;
		case "encrypt": return `${stem}_encrypted.3ds`;
	}
}
var STORAGE_3DS_KEYS_TEXT = "finalrom_3ds_keys_text_v1";
var STORAGE_3DS_KEYS_NAME = "finalrom_3ds_keys_name_v1";
var ThreeDsTab = () => {
	const { settings, locale, t, showError, showInfo, showSaved } = useApp();
	const [nativeAndroid] = (0, import_react.useState)(() => isNativeAndroid());
	const [mode, setMode] = (0, import_react.useState)("single");
	const [keysText, setKeysText] = (0, import_react.useState)(() => localStorage.getItem(STORAGE_3DS_KEYS_TEXT));
	const [keysName, setKeysName] = (0, import_react.useState)(() => localStorage.getItem(STORAGE_3DS_KEYS_NAME));
	const [parsedKeys, setParsedKeys] = (0, import_react.useState)(() => {
		const raw = localStorage.getItem(STORAGE_3DS_KEYS_TEXT);
		if (!raw) return null;
		try {
			return parseThreeDsKeys(raw);
		} catch {
			return null;
		}
	});
	const [selectedSource, setSelectedSource] = (0, import_react.useState)(null);
	const [singleRunning, setSingleRunning] = (0, import_react.useState)(false);
	const [singleProgress, setSingleProgress] = (0, import_react.useState)({
		fraction: 0,
		message: ""
	});
	const [singleResult, setSingleResult] = (0, import_react.useState)(null);
	const [batchItems, setBatchItems] = (0, import_react.useState)([]);
	const [batchRunning, setBatchRunning] = (0, import_react.useState)(false);
	const [batchStartTime, setBatchStartTime] = (0, import_react.useState)(null);
	const abortRef = (0, import_react.useRef)(null);
	const keysInputRef = (0, import_react.useRef)(null);
	const singleInputRef = (0, import_react.useRef)(null);
	const batchInputRef = (0, import_react.useRef)(null);
	const folderInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const onCleared = () => {
			setKeysText(null);
			setKeysName(null);
			setParsedKeys(null);
		};
		window.addEventListener("finalrom-cache-cleared", onCleared);
		return () => window.removeEventListener("finalrom-cache-cleared", onCleared);
	}, []);
	const isRunning = singleRunning || batchRunning;
	const handlePickKeys = async (file) => {
		try {
			const text = await file.text();
			const keys = parseThreeDsKeys(text);
			localStorage.setItem(STORAGE_3DS_KEYS_TEXT, text);
			localStorage.setItem(STORAGE_3DS_KEYS_NAME, file.name);
			setKeysText(text);
			setKeysName(file.name);
			setParsedKeys(keys);
		} catch (err) {
			showError(err instanceof Error ? err.message : String(err));
		}
	};
	const toWebSource = (file) => ({
		kind: "web",
		id: `${file.name}:${file.size}-${Math.random().toString(36).slice(2)}`,
		name: file.name,
		size: file.size,
		file
	});
	const addBatchSources = (sources) => {
		const valid = sources.filter((s) => isThreeDsOrCia(s.name));
		if (valid.length === 0) {
			if (sources.length > 0) showError(t("dragDropOnly3ds"));
			return;
		}
		setBatchItems((prev) => {
			const existingKeys = new Set(prev.map((i) => `${i.source.name}:${i.source.size}`));
			const added = [];
			for (const source of valid) {
				const key = `${source.name}:${source.size}`;
				if (!existingKeys.has(key)) {
					existingKeys.add(key);
					added.push({
						id: source.id,
						source,
						status: "idle",
						fraction: 0,
						message: ""
					});
				}
			}
			return [...prev, ...added];
		});
	};
	const handleFilesDropped = (files) => {
		if (mode === "single") {
			const found = files.find((f) => isThreeDsOrCia(f.name));
			if (found) {
				setSelectedSource(toWebSource(found));
				setSingleResult(null);
			} else showError(t("dragDropOnly3ds"));
		} else addBatchSources(files.map(toWebSource));
	};
	const handleNativeBrowseSingle = async () => {
		const picked = await pickNativeFiles(false);
		if (picked.length === 0) return;
		const f = picked[0];
		if (!isThreeDsOrCia(f.name)) {
			showError(t("dragDropOnly3ds"));
			return;
		}
		setSelectedSource({
			kind: "native",
			id: `${f.uri}-${Date.now()}`,
			name: f.name,
			size: f.size,
			uri: f.uri
		});
		setSingleResult(null);
	};
	const handleNativeBrowseBatch = async () => {
		const picked = await pickNativeFiles(true);
		if (picked.length === 0) return;
		addBatchSources(picked.map((f) => ({
			kind: "native",
			id: `${f.uri}-${Math.random().toString(36).slice(2)}`,
			name: f.name,
			size: f.size,
			uri: f.uri
		})));
	};
	const executeSourceAction = async (source, action, signal, onProgress) => {
		if (action === "toCia" && !is3dsFile(source.name)) throw new Error(t("errInvalidFileType"));
		if (action === "to3ds" && !isCiaFile(source.name)) throw new Error(t("errInvalidFileType"));
		if ((action === "decrypt" || action === "encrypt") && !parsedKeys) throw new Error(t("keysRequired3ds"));
		if ((action === "decrypt" || action === "encrypt") && !is3dsFile(source.name)) throw new Error(t("errInvalidFileType"));
		if (source.kind === "native") {
			const outputName = outputNameForAction(source.name, action);
			const res = await runNative3dsJob({
				action,
				uri: source.uri,
				outputName,
				keysText: keysText ?? "",
				trim: settings.trimPadding,
				signal,
				onProgress: (fraction, message) => onProgress({
					fraction,
					message
				})
			});
			return {
				alreadyDecrypted: res.alreadyDecrypted,
				savedPath: res.savedPath,
				outputName: res.outputName || outputName
			};
		}
		let webRes;
		if (action === "toCia") webRes = await convert3dsToCia(source.file, parsedKeys, {
			signal,
			onProgress
		});
		else if (action === "to3ds") webRes = await convertCiaTo3ds(source.file, parsedKeys, {
			trim: settings.trimPadding,
			signal,
			onProgress
		});
		else webRes = await processThreeDsRom(source.file, action, parsedKeys, {
			trim: settings.trimPadding,
			signal,
			onProgress
		});
		return webRes;
	};
	const runSingle = async (action) => {
		if (!selectedSource) return;
		if ((action === "decrypt" || action === "encrypt") && !parsedKeys) {
			showError(t("keysRequired3ds"));
			return;
		}
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setSingleRunning(true);
		setSingleResult(null);
		setSingleProgress({
			fraction: 0,
			message: t("statusIdle")
		});
		const started = performance.now();
		try {
			const res = await executeSourceAction(selectedSource, action, ctrl.signal, (p) => setSingleProgress(p));
			let savedPath = res.savedPath;
			if (!res.alreadyDecrypted && res.outputBlob && res.outputName) savedPath = (await downloadBlobAsync(res.outputBlob, res.outputName)).savedPath || savedPath;
			const durationSec = ((performance.now() - started) / 1e3).toFixed(2);
			setSingleResult({
				...res,
				savedPath,
				durationSec
			});
			if (res.alreadyDecrypted) showInfo(t("alreadyDecryptedMessage"));
			else if (savedPath || res.outputBlob && res.outputName) showSaved(savedPath || res.outputName || selectedSource.name, res.outputBlob, `${durationSec}s`);
		} catch (err) {
			if (err.name !== "AbortError") showError(err instanceof Error ? err.message : String(err));
		} finally {
			setSingleRunning(false);
			abortRef.current = null;
		}
	};
	const runBatch = async (action) => {
		if (batchItems.length === 0) return;
		if ((action === "decrypt" || action === "encrypt") && !parsedKeys) {
			showError(t("keysRequired3ds"));
			return;
		}
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setBatchRunning(true);
		const startMs = Date.now();
		setBatchStartTime(startMs);
		setBatchItems((prev) => prev.map((item) => ({
			...item,
			status: "idle",
			fraction: 0,
			message: "",
			error: void 0,
			resultBlob: void 0,
			resultName: void 0,
			savedPath: void 0
		})));
		let successCount = 0;
		let failCount = 0;
		for (let i = 0; i < batchItems.length; i++) {
			if (ctrl.signal.aborted) break;
			const item = batchItems[i];
			const itemStart = performance.now();
			setBatchItems((prev) => prev.map((x, idx) => idx === i ? {
				...x,
				status: "running",
				fraction: 0
			} : x));
			try {
				const res = await executeSourceAction(item.source, action, ctrl.signal, (p) => {
					setBatchItems((prev) => prev.map((x, idx) => idx === i ? {
						...x,
						fraction: p.fraction,
						message: p.message
					} : x));
				});
				let savedPath = res.savedPath;
				if (res.outputBlob && res.outputName && !res.alreadyDecrypted) savedPath = (await downloadBlobAsync(res.outputBlob, res.outputName)).savedPath || savedPath;
				const dur = ((performance.now() - itemStart) / 1e3).toFixed(2);
				successCount++;
				setBatchItems((prev) => prev.map((x, idx) => idx === i ? {
					...x,
					status: "success",
					fraction: 1,
					alreadyDecrypted: res.alreadyDecrypted,
					trimmedBytes: res.trimmedBytes,
					durationSec: dur,
					resultBlob: res.outputBlob,
					resultName: res.outputName,
					savedPath
				} : x));
			} catch (err) {
				if (err.name === "AbortError") break;
				failCount++;
				setBatchItems((prev) => prev.map((x, idx) => idx === i ? {
					...x,
					status: "failure",
					error: err instanceof Error ? err.message : String(err)
				} : x));
			}
		}
		const totalSec = ((Date.now() - startMs) / 1e3).toFixed(2);
		setBatchRunning(false);
		setBatchStartTime(null);
		abortRef.current = null;
		if (!ctrl.signal.aborted) showInfo(t("batchSummary", {
			success: successCount,
			failed: failCount,
			time: totalSec
		}));
	};
	const completedCount = batchItems.filter((i) => i.status === "success" || i.status === "failure").length;
	const overallFraction = batchItems.length === 0 ? 0 : batchItems.reduce((sum, it) => sum + (it.status === "success" || it.status === "failure" ? 1 : it.status === "running" ? it.fraction : 0), 0) / batchItems.length;
	let etaText = "";
	if (batchStartTime && overallFraction > .01) {
		const elapsedSec = (Date.now() - batchStartTime) / 1e3;
		if (elapsedSec > .5) {
			const remainingSec = elapsedSec / overallFraction - elapsedSec;
			if (remainingSec > .5) etaText = ` • ${t("etaSecondsLeft", { seconds: remainingSec.toFixed(0) })}`;
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DragDropZone, {
		hintText: mode === "single" ? t("dragDropHintSingle") : t("dragDropHintBatch"),
		onFilesDropped: handleFilesDropped,
		className: "flex h-full flex-col",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-4 p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-segmented grid grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: isRunning,
						onClick: () => setMode("single"),
						"data-active": mode === "single",
						style: { color: mode === "single" ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
						className: "glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(File, { className: "h-4 w-4" }), t("tabSingleFile")]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: isRunning,
						onClick: () => setMode("batch"),
						"data-active": mode === "batch",
						style: { color: mode === "batch" ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
						className: "glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Library, { className: "h-4 w-4" }), t("tabBatchMode")]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "m3-card glass-refract-rim flex items-center justify-between gap-3 px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
								className: "h-5 w-5 shrink-0",
								style: { color: parsedKeys ? "var(--md-primary)" : "var(--md-on-surface-variant)" }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate text-sm font-medium",
								style: { color: parsedKeys ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
								children: keysName && parsedKeys ? keysName : t("keysOptionalConvert")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: keysInputRef,
							type: "file",
							accept: ".txt",
							className: "hidden",
							onChange: (e) => {
								const f = e.target.files?.[0];
								if (f) handlePickKeys(f);
								e.target.value = "";
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: isRunning,
							onClick: () => keysInputRef.current?.click(),
							className: "m3-outlined-btn shrink-0 !min-h-[38px] !py-1.5 !px-3.5 text-xs",
							children: t("btnBrowseKeys")
						})
					]
				}),
				mode === "single" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-1 flex-col justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "m3-card glass-refract-rim flex flex-col items-center justify-center gap-3 p-6 text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "max-w-full truncate text-base font-medium",
										children: selectedSource ? selectedSource.name : t("errNoFileSelected")
									}),
									selectedSource && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										style: { color: "var(--md-on-surface-variant)" },
										className: "text-xs tabular-nums",
										children: formatBytes(selectedSource.size, locale)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: singleInputRef,
										type: "file",
										accept: ".3ds,.cia",
										className: "hidden",
										onChange: (e) => {
											const f = e.target.files?.[0];
											if (f) {
												setSelectedSource(toWebSource(f));
												setSingleResult(null);
											}
											e.target.value = "";
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isRunning,
										onClick: () => nativeAndroid ? void handleNativeBrowseSingle() : singleInputRef.current?.click(),
										className: "m3-outlined-btn",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderOpen, { className: "h-4 w-4" }), t("btnBrowse")]
									})
								]
							}),
							singleRunning && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 px-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "m3-progress-track",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "m3-progress-bar",
										style: { width: `${Math.round(singleProgress.fraction * 100)}%` }
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-center text-sm tabular-nums",
									style: { color: "var(--md-on-surface-variant)" },
									children: singleProgress.message || t("statusIdle")
								})]
							}),
							!singleRunning && singleResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2 text-center",
								children: singleResult.alreadyDecrypted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									style: { color: "var(--md-success)" },
									children: t("alreadyDecryptedMessage")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium tabular-nums",
										style: { color: "var(--md-success)" },
										children: t("doneInSeconds", { seconds: singleResult.durationSec })
									}),
									singleResult.savedPath && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("chdSavedNative", { path: singleResult.savedPath })
									}),
									(singleResult.trimmedBytes ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs tabular-nums",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("trimMessage", { saved: singleResult.trimmedBytes.toLocaleString(locale) })
									}),
									singleResult.outputBlob && singleResult.outputName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void downloadBlobAsync(singleResult.outputBlob, singleResult.outputName),
										className: "m3-outlined-btn mt-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }),
											t("btnDownload"),
											" (",
											singleResult.outputName,
											")"
										]
									})
								] })
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap justify-center gap-3 pb-2",
						children: singleRunning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => abortRef.current?.abort(),
							className: "m3-filled-btn",
							style: {
								background: "var(--md-error)",
								color: "var(--md-on-error)"
							},
							children: t("btnCancel")
						}) : selectedSource && isCiaFile(selectedSource.name) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => runSingle("to3ds"),
							className: "m3-filled-btn whitespace-nowrap",
							children: t("btnConvertTo3ds")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !selectedSource || !parsedKeys,
								onClick: () => runSingle("decrypt"),
								className: "m3-filled-btn whitespace-nowrap",
								children: t("btnDecrypt")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !selectedSource || !parsedKeys,
								onClick: () => runSingle("encrypt"),
								className: "m3-filled-btn whitespace-nowrap",
								children: t("btnEncrypt")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !selectedSource || !is3dsFile(selectedSource.name),
								onClick: () => runSingle("toCia"),
								className: "m3-outlined-btn whitespace-nowrap",
								children: t("btnConvertToCia")
							})
						] })
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-1 flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap justify-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: batchInputRef,
									type: "file",
									accept: ".3ds,.cia",
									multiple: true,
									className: "hidden",
									onChange: (e) => {
										if (e.target.files) addBatchSources(Array.from(e.target.files).map(toWebSource));
										e.target.value = "";
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: folderInputRef,
									type: "file",
									multiple: true,
									webkitdirectory: "",
									className: "hidden",
									onChange: (e) => {
										if (e.target.files) addBatchSources(Array.from(e.target.files).map(toWebSource));
										e.target.value = "";
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isRunning,
									onClick: () => nativeAndroid ? void handleNativeBrowseBatch() : batchInputRef.current?.click(),
									className: "m3-filled-btn",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderOpen, { className: "h-4 w-4" }), t("btnBrowse")]
								}),
								!nativeAndroid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isRunning,
									onClick: () => folderInputRef.current?.click(),
									className: "m3-filled-btn",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Library, { className: "h-4 w-4" }), t("btnBrowseFolder")]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: isRunning || batchItems.length === 0,
									onClick: () => setBatchItems([]),
									className: "m3-outlined-btn",
									children: t("btnClearQueue")
								})
							]
						}),
						batchRunning && batchItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card glass-refract-rim p-4",
							style: {
								backgroundColor: "color-mix(in srgb, var(--md-primary-container) 35%, transparent)",
								borderColor: "color-mix(in srgb, var(--md-primary) 30%, transparent)"
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-2 flex items-center justify-between text-xs font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("batchOverallTitle") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "tabular-nums",
										style: { color: "var(--md-primary)" },
										children: [t("queueFileProgress", {
											current: completedCount,
											total: batchItems.length
										}), etaText]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "m3-progress-track",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "m3-progress-bar",
										style: { width: `${Math.round(overallFraction * 100)}%` }
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-xs tabular-nums",
									style: { color: "var(--md-on-surface-variant)" },
									children: t("overallProgress", { percent: (overallFraction * 100).toFixed(1) })
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[200px]",
							children: batchItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-full min-h-[180px] items-center justify-center text-sm",
								style: { color: "var(--md-on-surface-variant)" },
								children: t("dragDropHintBatch")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y",
								style: { borderColor: "var(--md-outline-variant)" },
								children: batchItems.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-3 px-3 py-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "truncate text-sm font-medium",
													children: item.source.name
												}),
												item.status === "failure" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs",
													style: { color: "var(--md-error)" },
													children: item.error || t("statusError")
												}),
												item.status === "running" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs tabular-nums",
													style: { color: "var(--md-on-surface-variant)" },
													children: item.message
												}),
												item.status === "success" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs tabular-nums",
													style: { color: "var(--md-success)" },
													children: item.alreadyDecrypted ? t("alreadyDecryptedMessage") : [
														item.trimmedBytes && item.trimmedBytes > 0 ? t("trimMessage", { saved: item.trimmedBytes.toLocaleString(locale) }) : null,
														item.durationSec ? t("doneInSeconds", { seconds: item.durationSec }) : null,
														item.savedPath ? item.savedPath : null
													].filter(Boolean).join(" · ")
												})
											]
										}),
										item.status === "success" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [item.resultBlob && item.resultName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void downloadBlobAsync(item.resultBlob, item.resultName),
												className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer",
												title: t("btnDownload"),
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
													className: "h-4 w-4",
													style: { color: "var(--md-primary)" }
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
												className: "h-5 w-5",
												style: { color: "var(--md-success)" }
											})]
										}),
										item.status === "failure" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleExclamationPoint, {
											className: "h-5 w-5 shrink-0",
											style: { color: "var(--md-error)" }
										}),
										item.status === "running" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-24",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "m3-progress-track",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "m3-progress-bar",
													style: { width: `${Math.round(item.fraction * 100)}%` }
												})
											})
										}),
										item.status === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: isRunning,
											onClick: () => setBatchItems((prev) => prev.filter((_, i) => i !== idx)),
											className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash, { className: "h-4 w-4" })
										})
									]
								}, item.id))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap justify-center gap-3 pb-2",
							children: batchRunning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => abortRef.current?.abort(),
								className: "m3-filled-btn",
								style: {
									background: "var(--md-error)",
									color: "var(--md-on-error)"
								},
								children: t("btnCancel")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [(!batchItems.some((i) => isCiaFile(i.source.name)) || batchItems.some((i) => is3dsFile(i.source.name))) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: batchItems.length === 0 || !parsedKeys,
									onClick: () => runBatch("decrypt"),
									className: "m3-filled-btn whitespace-nowrap",
									children: t("btnDecrypt")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: batchItems.length === 0 || !parsedKeys,
									onClick: () => runBatch("encrypt"),
									className: "m3-filled-btn whitespace-nowrap",
									children: t("btnEncrypt")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: batchItems.length === 0,
									onClick: () => runBatch("toCia"),
									className: "m3-outlined-btn whitespace-nowrap",
									children: t("btnConvertToCia")
								})
							] }), batchItems.some((i) => isCiaFile(i.source.name)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: batchItems.length === 0,
								onClick: () => runBatch("to3ds"),
								className: "m3-filled-btn whitespace-nowrap",
								children: t("btnConvertTo3ds")
							})] })
						})
					]
				})
			]
		})
	});
};
// src/engines/patcher.ts
var PatchError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "PatchError";
	}
};
var SUPPORTED_PATCH_EXTENSIONS = /* @__PURE__ */ new Set([
	"ips",
	"ips32",
	"ups",
	"bps",
	"ppf",
	"aps",
	"ebp",
	"dps",
	"jmp",
	"xdelta",
	"xdelta3",
	"xd",
	"vcdiff"
]);
function getExtension(filename) {
	const dot = filename.lastIndexOf(".");
	return dot === -1 ? "" : filename.slice(dot + 1).toLowerCase();
}
function isSupportedPatch(filename) {
	return SUPPORTED_PATCH_EXTENSIONS.has(getExtension(filename));
}
function getPatchFormatName(filename) {
	switch (getExtension(filename)) {
		case "ips": return "IPS";
		case "ips32": return "IPS32";
		case "ups": return "UPS";
		case "bps": return "BPS";
		case "ppf": return "PPF";
		case "aps": return "APS";
		case "ebp": return "EBP";
		case "dps": return "DPS";
		case "jmp": return "JMP";
		case "xdelta":
		case "xdelta3":
		case "xd":
		case "vcdiff": return "xdelta";
		default: return null;
	}
}
function readU32LE$2(b, off) {
	return (b[off] | b[off + 1] << 8 | b[off + 2] << 16 | b[off + 3] << 24) >>> 0;
}
function readU16LE$1(b, off) {
	return (b[off] | b[off + 1] << 8) >>> 0;
}
function bytesEqual(a, b) {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
	return true;
}
function startsWithAscii(bytes, ascii) {
	if (bytes.length < ascii.length) return false;
	for (let i = 0; i < ascii.length; i++) if (bytes[i] !== ascii.charCodeAt(i)) return false;
	return true;
}
async function verifyPatchCompatibility(patchFile, romFile) {
	const ext = getExtension(patchFile.name);
	try {
		if (ext === "bps" || ext === "ups") {
			if (patchFile.size < 12) return "unverifiable";
			const expectedCrc = readU32LE$2(new Uint8Array(await patchFile.slice(patchFile.size - 12, patchFile.size - 8).arrayBuffer()), 0);
			return await crc32OfFile(romFile) === expectedCrc ? "compatible" : "incompatible";
		}
		if (ext === "ppf") {
			if (patchFile.size < 61) return "unverifiable";
			const magic = new Uint8Array(await patchFile.slice(0, 5).arrayBuffer());
			if (magic[0] !== 80 || magic[1] !== 80 || magic[2] !== 70) return "unverifiable";
			const version = magic[3] - 48;
			if (version === 2) {
				const hdr = new Uint8Array(await patchFile.slice(56, 1084).arrayBuffer());
				if (readU32LE$2(hdr, 0) !== romFile.size) return "incompatible";
				const patchBlock = hdr.subarray(4, 1028);
				const romBlock = new Uint8Array(await romFile.slice(37664, 38688).arrayBuffer());
				if (patchBlock.length === 1024 && romBlock.length === 1024) return bytesEqual(patchBlock, romBlock) ? "compatible" : "incompatible";
			} else if (version === 3) {
				const flags = new Uint8Array(await patchFile.slice(56, 58).arrayBuffer());
				const imageType = flags[0];
				if (flags[1] === 1) {
					const patchBlock = new Uint8Array(await patchFile.slice(60, 1084).arrayBuffer());
					const offset = imageType === 1 ? 32928 : 37664;
					const romBlock = new Uint8Array(await romFile.slice(offset, offset + 1024).arrayBuffer());
					if (patchBlock.length === 1024 && romBlock.length === 1024) return bytesEqual(patchBlock, romBlock) ? "compatible" : "incompatible";
				}
			}
		}
		if (ext === "jmp") {
			const expectedCrc = extractJmpExpectedCrc(await patchFile.slice(0, Math.min(patchFile.size, 8192)).text());
			if (expectedCrc !== null) return await crc32OfFile(romFile) === expectedCrc ? "compatible" : "incompatible";
		}
	} catch {}
	return "unverifiable";
}
var GrowableBuffer = class {
	buf;
	maxWritten = 0;
	constructor(initialBytes) {
		if (initialBytes) {
			this.buf = new Uint8Array(initialBytes.length);
			this.buf.set(initialBytes);
			this.maxWritten = initialBytes.length;
		} else {
			this.buf = /* @__PURE__ */ new Uint8Array(65536);
			this.maxWritten = 0;
		}
	}
	ensure(end) {
		if (end <= this.buf.length) return;
		let newLen = Math.max(this.buf.length * 2, end);
		const next = new Uint8Array(newLen);
		next.set(this.buf.subarray(0, this.maxWritten));
		this.buf = next;
	}
	writeAt(offset, data) {
		const end = offset + data.length;
		this.ensure(end);
		this.buf.set(data, offset);
		if (end > this.maxWritten) this.maxWritten = end;
	}
	fillAt(offset, length, value) {
		const end = offset + length;
		this.ensure(end);
		this.buf.fill(value, offset, end);
		if (end > this.maxWritten) this.maxWritten = end;
	}
	readSlice(offset, length) {
		if (offset >= this.maxWritten) return /* @__PURE__ */ new Uint8Array(0);
		return this.buf.subarray(offset, Math.min(offset + length, this.maxWritten));
	}
	truncate(length) {
		this.ensure(length);
		this.maxWritten = length;
	}
	get length() {
		return this.maxWritten;
	}
	toUint8Array() {
		return this.buf.slice(0, this.maxWritten);
	}
};
function applyIps(patch, rom, formatOverride) {
	if (patch.length < 14) throw new PatchError("Patch file is too small or corrupted.");
	const isIps32 = startsWithAscii(patch, "IPS32");
	const isIps = startsWithAscii(patch, "PATCH");
	if (!isIps32 && !isIps) throw new PatchError(formatOverride === "EBP" ? "Not a valid EBP patch." : "Not a valid IPS patch.");
	const format = formatOverride ?? (isIps32 ? "IPS32" : "IPS");
	const out = new GrowableBuffer(rom);
	let pos = 5;
	const eofMarker = isIps32 ? 0x45454f46 : 4542278;
	const offsetBytes = isIps32 ? 4 : 3;
	while (pos + offsetBytes <= patch.length) {
		let offset = 0;
		for (let i = 0; i < offsetBytes; i++) offset = offset * 256 + patch[pos++];
		if (offset === eofMarker) {
			if (pos + offsetBytes <= patch.length) {
				let truncSize = 0;
				for (let i = 0; i < offsetBytes; i++) truncSize = truncSize * 256 + patch[pos++];
				out.truncate(truncSize);
			}
			break;
		}
		if (pos + 2 > patch.length) break;
		let size = patch[pos] << 8 | patch[pos + 1];
		pos += 2;
		if (size === 0) {
			if (pos + 3 > patch.length) break;
			const rleSize = patch[pos] << 8 | patch[pos + 1];
			const val = patch[pos + 2];
			pos += 3;
			out.fillAt(offset, rleSize, val);
		} else {
			if (pos + size > patch.length) size = patch.length - pos;
			out.writeAt(offset, patch.subarray(pos, pos + size));
			pos += size;
		}
	}
	return {
		format,
		checks: [],
		output: out.toUint8Array()
	};
}
function applyBps(patch, rom, ignoreChecksum) {
	if (patch.length < 19) throw new PatchError("Patch file is too small or corrupted.");
	if (!startsWithAscii(patch, "BPS1")) throw new PatchError("Not a valid BPS patch.");
	const sourceCrc = readU32LE$2(patch, patch.length - 12);
	const targetCrc = readU32LE$2(patch, patch.length - 8);
	const patchCrc = readU32LE$2(patch, patch.length - 4);
	if (!ignoreChecksum) {
		if (crc32Bytes(patch, 0, patch.length - 4) !== patchCrc) throw new PatchError("Patch file is corrupted (CRC mismatch).");
		if (crc32Bytes(rom) !== sourceCrc) throw new PatchError("ROM is not compatible with this patch.");
	}
	let pOff = 4;
	const decode = () => {
		let offset = 0;
		let shift = 1;
		while (true) {
			if (pOff >= patch.length) throw new PatchError("Unexpected end of BPS patch.");
			const x = patch[pOff++];
			offset += (x & 127) * shift;
			if ((x & 128) !== 0) break;
			shift *= 128;
			offset += shift;
		}
		return offset;
	};
	decode();
	const targetSize = decode();
	const metadataSize = decode();
	pOff += metadataSize;
	const out = new Uint8Array(targetSize);
	let outputPos = 0;
	let romRelOffset = 0;
	let outRelOffset = 0;
	while (pOff < patch.length - 12) {
		const raw = decode();
		const mode = raw & 3;
		const length = Math.floor(raw / 4) + 1;
		if (mode === 0) {
			out.set(rom.subarray(outputPos, outputPos + length), outputPos);
			outputPos += length;
		} else if (mode === 1) {
			out.set(patch.subarray(pOff, pOff + length), outputPos);
			pOff += length;
			outputPos += length;
		} else if (mode === 2) {
			const offRaw = decode();
			const delta = ((offRaw & 1) !== 0 ? -1 : 1) * Math.floor(offRaw / 2);
			romRelOffset += delta;
			out.set(rom.subarray(romRelOffset, romRelOffset + length), outputPos);
			romRelOffset += length;
			outputPos += length;
		} else {
			const offRaw = decode();
			const delta = ((offRaw & 1) !== 0 ? -1 : 1) * Math.floor(offRaw / 2);
			outRelOffset += delta;
			for (let k = 0; k < length; k++) out[outputPos++] = out[outRelOffset++];
		}
	}
	if (!ignoreChecksum) {
		if (crc32Bytes(out) !== targetCrc) throw new PatchError("Wrong checksum after patching.");
	}
	const outcome = ignoreChecksum ? "skipped" : "passed";
	return {
		format: "BPS",
		checks: [
			{
				label: "Patch (CRC32)",
				outcome
			},
			{
				label: "Source ROM (CRC32)",
				outcome
			},
			{
				label: "Output (CRC32)",
				outcome
			}
		],
		output: out
	};
}
function applyUps(patch, rom, ignoreChecksum) {
	if (patch.length < 18) throw new PatchError("Patch file is too small or corrupted.");
	if (!startsWithAscii(patch, "UPS1")) throw new PatchError("Not a valid UPS patch.");
	const len = patch.length;
	let inputCrc = readU32LE$2(patch, len - 12);
	let outputCrc = readU32LE$2(patch, len - 8);
	const patchCrc = readU32LE$2(patch, len - 4);
	if (!ignoreChecksum) {
		if (crc32Bytes(patch, 0, len - 4) !== patchCrc) throw new PatchError("Patch file is corrupted (CRC mismatch).");
	}
	let pPos = 4;
	const decode = () => {
		let offset = 0;
		let shift = 1;
		while (true) {
			if (pPos >= len) throw new PatchError("Unexpected end of UPS patch.");
			const x = patch[pPos++];
			offset += (x & 127) * shift;
			if ((x & 128) !== 0) break;
			shift *= 128;
			offset += shift;
		}
		return offset;
	};
	let xSize = decode();
	let ySize = decode();
	const romLen = rom.length;
	const realRomCrc = crc32Bytes(rom);
	if (romLen === xSize && realRomCrc === inputCrc) {} else if (romLen === ySize && realRomCrc === outputCrc) {
		[xSize, ySize] = [ySize, xSize];
		[inputCrc, outputCrc] = [outputCrc, inputCrc];
	} else if (!ignoreChecksum) throw new PatchError("ROM is not compatible with this patch.");
	const out = new Uint8Array(ySize);
	let outPos = 0;
	let romCursor = 0;
	let offset = 0;
	while (pPos < len - 12) {
		offset += decode();
		if (offset > ySize) continue;
		const copyLen = offset - outPos;
		if (copyLen > 0) {
			const available = romLen - romCursor;
			const n = Math.min(copyLen, Math.max(available, 0));
			if (n > 0) {
				out.set(rom.subarray(romCursor, romCursor + n), outPos);
				romCursor += n;
			}
			outPos = offset;
		}
		for (let i = offset; i < ySize; i++) {
			const x = patch[pPos++];
			offset++;
			if (x === 0) break;
			let y = 0;
			if (i < xSize) {
				y = romCursor < romLen ? rom[romCursor] : 0;
				romCursor++;
			}
			out[outPos++] = (x ^ y) & 255;
		}
	}
	const tail = ySize - outPos;
	if (tail > 0) {
		const available = romLen - romCursor;
		const n = Math.min(tail, Math.max(available, 0));
		if (n > 0) out.set(rom.subarray(romCursor, romCursor + n), outPos);
	}
	if (!ignoreChecksum) {
		if (crc32Bytes(out) !== outputCrc) throw new PatchError("Wrong checksum after patching.");
	}
	const outcome = ignoreChecksum ? "skipped" : "passed";
	return {
		format: "UPS",
		checks: [
			{
				label: "Patch (CRC32)",
				outcome
			},
			{
				label: "Source ROM (CRC32)",
				outcome
			},
			{
				label: "Output (CRC32)",
				outcome
			}
		],
		output: out
	};
}
function applyPpf(patch, rom, ignoreChecksum) {
	if (patch.length < 61) throw new PatchError("Patch file is too small or corrupted.");
	if (!startsWithAscii(patch, "PPF")) throw new PatchError("Not a valid PPF patch.");
	const version = patch[3] - 48;
	if (version < 1 || version > 3) throw new PatchError("Not a valid PPF patch.");
	const out = new GrowableBuffer(rom);
	const checks = [];
	const getSizeFileId = (ver) => {
		const off = ver === 2 ? patch.length - 8 : patch.length - 6;
		if (off < 0) return 0;
		const diz = patch.subarray(off, off + 4);
		if (diz[0] !== 46 || diz[1] !== 68 || diz[2] !== 73 || diz[3] !== 90) return 0;
		const size = ver === 2 ? readU32LE$2(patch, patch.length - 4) : readU16LE$1(patch, patch.length - 2);
		return Math.min(size, 3072);
	};
	if (version === 1) {
		let pos = 56;
		while (pos + 5 <= patch.length) {
			const offset = readU32LE$2(patch, pos);
			const chunkSize = patch[pos + 4];
			pos += 5;
			if (chunkSize <= 0 || pos + chunkSize > patch.length) break;
			out.writeAt(offset, patch.subarray(pos, pos + chunkSize));
			pos += chunkSize;
		}
	} else if (version === 2) {
		const romSize = readU32LE$2(patch, 56);
		if (!ignoreChecksum && romSize !== rom.length) throw new PatchError("ROM is not compatible with this patch.");
		const patchBlock = patch.subarray(60, 1084);
		const romBlock = out.readSlice(37664, 1024);
		if (!ignoreChecksum && !bytesEqual(patchBlock, romBlock)) throw new PatchError("ROM is not compatible with this patch.");
		const outcome = ignoreChecksum ? "skipped" : "passed";
		checks.push({
			label: "ROM size",
			outcome
		}, {
			label: "ROM data block",
			outcome
		});
		let dataEnd = patch.length;
		const fid = getSizeFileId(2);
		if (fid > 0) dataEnd -= 18 + fid + 16 + 4;
		let pos = 1084;
		while (pos + 5 <= dataEnd) {
			const offset = readU32LE$2(patch, pos);
			const chunkSize = patch[pos + 4];
			pos += 5;
			if (chunkSize <= 0 || pos + chunkSize > dataEnd) break;
			out.writeAt(offset, patch.subarray(pos, pos + chunkSize));
			pos += chunkSize;
		}
	} else {
		const imageType = patch[56];
		const blockCheck = patch[57];
		const undo = patch[58];
		if (blockCheck === 1) {
			const patchBlock = patch.subarray(60, 1084);
			const romOffset = imageType === 1 ? 32928 : 37664;
			const romBlock = out.readSlice(romOffset, 1024);
			if (!ignoreChecksum && !bytesEqual(patchBlock, romBlock)) throw new PatchError("ROM is not compatible with this patch.");
			checks.push({
				label: "ROM data block",
				outcome: ignoreChecksum ? "skipped" : "passed"
			});
		}
		let dataEnd = patch.length;
		const fid = getSizeFileId(3);
		if (fid > 0) dataEnd -= 18 + fid + 16 + 2;
		let pos = blockCheck === 1 ? 1084 : 60;
		const dv = new DataView(patch.buffer, patch.byteOffset, patch.byteLength);
		while (pos + 9 <= dataEnd) {
			const offset = Number(dv.getBigUint64(pos, true));
			const chunkSize = patch[pos + 8];
			pos += 9;
			if (chunkSize <= 0 || pos + chunkSize > dataEnd) break;
			out.writeAt(offset, patch.subarray(pos, pos + chunkSize));
			pos += chunkSize;
			if (undo === 1) pos += chunkSize;
		}
	}
	return {
		format: "PPF",
		checks,
		output: out.toUint8Array()
	};
}
function applyAps(patch, rom, ignoreChecksum) {
	if (startsWithAscii(patch, "APS10")) return applyApsN64(patch, rom, ignoreChecksum);
	if (startsWithAscii(patch, "APS1")) return applyApsGba(patch, rom, ignoreChecksum);
	throw new PatchError("Not a valid APS patch.");
}
function applyApsGba(patch, rom, ignoreChecksum) {
	const out = new GrowableBuffer(rom);
	let pos = 4;
	const fileSize1 = readU32LE$2(patch, pos);
	const fileSize2 = readU32LE$2(patch, pos + 4);
	pos += 8;
	let isOriginal = false;
	let isModified = false;
	const chunkSize = 65536;
	while (pos < patch.length) {
		if (pos + 8 + chunkSize > patch.length) throw new PatchError("Not a valid APS patch.");
		const offset = readU32LE$2(patch, pos);
		const patchCrc1 = readU16LE$1(patch, pos + 4);
		const patchCrc2 = readU16LE$1(patch, pos + 6);
		pos += 8;
		const romChunk = out.readSlice(offset, chunkSize);
		const romBuf = new Uint8Array(chunkSize);
		romBuf.set(romChunk);
		const crc = crc16Calculate(romBuf);
		for (let i = 0; i < chunkSize; i++) romBuf[i] ^= patch[pos + i];
		pos += chunkSize;
		if (crc === patchCrc1) isOriginal = true;
		else if (crc === patchCrc2) isModified = true;
		else if (!ignoreChecksum) throw new PatchError("ROM is not compatible with this patch.");
		if (isOriginal && isModified) throw new PatchError("Not a valid APS patch.");
		out.writeAt(offset, romBuf);
	}
	if (isOriginal) out.truncate(fileSize2);
	else if (isModified) out.truncate(fileSize1);
	return {
		format: "APS",
		checks: [{
			label: "ROM (CRC16)",
			outcome: ignoreChecksum ? "skipped" : "passed"
		}],
		output: out.toUint8Array()
	};
}
function applyApsN64(patch, rom, ignoreChecksum) {
	let pos = 5;
	const patchType = patch[pos++];
	const encoding = patch[pos++];
	if (patchType !== 0 && patchType !== 1 || encoding !== 0) throw new PatchError("Not a valid APS patch.");
	pos += 50;
	let validatesHeader = false;
	if (patchType === 1) {
		validatesHeader = true;
		const endianness = patch[pos];
		const cartId = patch[pos + 1] << 8 | patch[pos + 2];
		const country = patch[pos + 3];
		const crc = patch.subarray(pos + 4, pos + 12);
		pos += 17;
		if (!ignoreChecksum) {
			if (rom.length < 64) throw new PatchError("ROM is not compatible with this patch.");
			if (endianness === 1 && rom[0] !== 128 || endianness === 0 && rom[0] !== 55) throw new PatchError("ROM is not compatible with this patch.");
			if (cartId !== (endianness === 1 ? rom[60] << 8 | rom[61] : rom[60] | rom[61] << 8)) throw new PatchError("ROM is not compatible with this patch.");
			if (country !== (endianness === 0 ? rom[63] : rom[62])) throw new PatchError("ROM is not compatible with this patch.");
			const romCrc = rom.slice(16, 24);
			if (endianness === 0) for (let i = 0; i < romCrc.length; i += 2) [romCrc[i], romCrc[i + 1]] = [romCrc[i + 1], romCrc[i]];
			if (!bytesEqual(crc, romCrc)) throw new PatchError("ROM is not compatible with this patch.");
		}
	}
	const outSize = readU32LE$2(patch, pos);
	pos += 4;
	const out = new GrowableBuffer(rom);
	while (pos + 5 <= patch.length) {
		const offset = readU32LE$2(patch, pos);
		pos += 4;
		const size = patch[pos++];
		if (size !== 0) {
			out.writeAt(offset, patch.subarray(pos, pos + size));
			pos += size;
		} else {
			const value = patch[pos++];
			const rleLen = patch[pos++];
			out.fillAt(offset, rleLen, value);
		}
	}
	out.truncate(outSize);
	return {
		format: "APS",
		checks: validatesHeader ? [{
			label: "ROM header",
			outcome: ignoreChecksum ? "skipped" : "passed"
		}] : [],
		output: out.toUint8Array()
	};
}
function applyDps(patch, rom, ignoreChecksum) {
	if (patch.length < 198) throw new PatchError("Patch file is too small or corrupted.");
	if (patch[193] !== 1) throw new PatchError("Not a valid DPS patch.");
	if (!ignoreChecksum) {
		if (readU32LE$2(patch, 194) !== rom.length) throw new PatchError("ROM is not compatible with this patch.");
	}
	const out = new GrowableBuffer();
	let pos = 198;
	while (pos + 5 <= patch.length) {
		const mode = patch[pos];
		const offset = readU32LE$2(patch, pos + 1);
		pos += 5;
		if (mode === 0) {
			const srcOffset = readU32LE$2(patch, pos);
			const length = readU32LE$2(patch, pos + 4);
			pos += 8;
			out.writeAt(offset, rom.subarray(srcOffset, srcOffset + length));
		} else if (mode === 1) {
			const length = readU32LE$2(patch, pos);
			pos += 4;
			out.writeAt(offset, patch.subarray(pos, pos + length));
			pos += length;
		}
	}
	return {
		format: "DPS",
		checks: [{
			label: "ROM size",
			outcome: ignoreChecksum ? "skipped" : "passed"
		}],
		output: out.toUint8Array()
	};
}
var VCD_DECOMPRESS = 1;
var VCD_CODETABLE = 2;
var VCD_APPHEADER = 4;
var VCD_SOURCE = 1;
var VCD_ADLER32 = 4;
function adler32(data) {
	let a = 1;
	let b = 0;
	for (let i = 0; i < data.length; i++) {
		a = (a + data[i]) % 65521;
		b = (b + a) % 65521;
	}
	return (b << 16 | a) >>> 0;
}
var DEFAULT_VCD_TABLE = (() => {
	const t = [];
	t.push([
		2,
		0,
		0,
		0,
		0,
		0
	]);
	for (let s = 0; s <= 17; s++) t.push([
		1,
		s,
		0,
		0,
		0,
		0
	]);
	for (let mode = 0; mode <= 8; mode++) {
		t.push([
			3,
			0,
			mode,
			0,
			0,
			0
		]);
		for (let s = 4; s <= 18; s++) t.push([
			3,
			s,
			mode,
			0,
			0,
			0
		]);
	}
	for (let mode = 0; mode <= 5; mode++) for (let s1 = 1; s1 <= 4; s1++) for (let s2 = 4; s2 <= 6; s2++) t.push([
		1,
		s1,
		0,
		3,
		s2,
		mode
	]);
	for (let mode = 6; mode <= 8; mode++) for (let s2 = 4; s2 <= 6; s2++) t.push([
		1,
		1,
		0,
		3,
		s2,
		mode
	]);
	for (let mode = 0; mode <= 8; mode++) t.push([
		3,
		4,
		mode,
		1,
		1,
		0
	]);
	return t;
})();
function applyXdelta(patch, rom, ignoreChecksum) {
	if (patch.length < 5 || patch[0] !== 214 || patch[1] !== 195 || patch[2] !== 196) throw new PatchError("Not a valid xdelta / VCDIFF patch.");
	let pos = 4;
	const hdrInd = patch[pos++];
	const readVarInt = () => {
		let val = 0;
		while (true) {
			if (pos >= patch.length) throw new PatchError("Unexpected end of VCDIFF stream.");
			const b = patch[pos++];
			val = val * 128 + (b & 127);
			if ((b & 128) === 0) return val;
		}
	};
	if (hdrInd & VCD_DECOMPRESS) {
		if (patch[pos++] !== 0) throw new PatchError("This xdelta3 patch uses secondary compression (LZMA/DJW/FGK), which is not supported in browser mode. Use uncompressed xdelta3 or BPS/IPS.");
	}
	if (hdrInd & VCD_CODETABLE) throw new PatchError("Custom VCDIFF code tables are not supported.");
	if (hdrInd & VCD_APPHEADER) {
		const appLen = readVarInt();
		pos += appLen;
	}
	const outChunks = [];
	let checkedAdler = false;
	while (pos < patch.length) {
		const winInd = patch[pos++];
		let srcSegLen = 0;
		let srcSegPos = 0;
		if (winInd & 3) {
			srcSegLen = readVarInt();
			srcSegPos = readVarInt();
		}
		const deltaLen = readVarInt();
		const deltaEnd = pos + deltaLen;
		const targetWinLen = readVarInt();
		if (patch[pos++] !== 0) throw new PatchError("Compressed VCDIFF window sections are not supported in browser mode.");
		const dataLen = readVarInt();
		const instLen = readVarInt();
		readVarInt();
		let expectedAdler = null;
		if (winInd & VCD_ADLER32) {
			expectedAdler = (patch[pos] << 24 | patch[pos + 1] << 16 | patch[pos + 2] << 8 | patch[pos + 3]) >>> 0;
			pos += 4;
		}
		let dataPos = pos;
		let instPos = pos + dataLen;
		let addrPos = instPos + instLen;
		pos = deltaEnd;
		const readSectionVarInt = (pRef) => {
			let val = 0;
			while (true) {
				const b = patch[pRef.p++];
				val = val * 128 + (b & 127);
				if ((b & 128) === 0) return val;
			}
		};
		const targetWin = new Uint8Array(targetWinLen);
		let targetPos = 0;
		const near = [
			0,
			0,
			0,
			0
		];
		const same = /* @__PURE__ */ new Int32Array(768);
		let nextNearSlot = 0;
		const decodeAddr = (here, mode, addrRef) => {
			let addr;
			if (mode === 0) addr = readSectionVarInt(addrRef);
			else if (mode === 1) addr = here - readSectionVarInt(addrRef);
			else if (mode >= 2 && mode <= 5) addr = near[mode - 2] + readSectionVarInt(addrRef);
			else {
				const m = mode - 6;
				addr = same[m * 256 + patch[addrRef.p++]];
			}
			near[nextNearSlot] = addr;
			nextNearSlot = nextNearSlot + 1 & 3;
			same[addr % 768] = addr;
			return addr;
		};
		const instRef = { p: instPos };
		const addrRef = { p: addrPos };
		const instEnd = instPos + instLen;
		const execInst = (type, sizeArg, mode) => {
			if (type === 0) return;
			const size = sizeArg === 0 ? readSectionVarInt(instRef) : sizeArg;
			if (type === 1) {
				targetWin.set(patch.subarray(dataPos, dataPos + size), targetPos);
				dataPos += size;
				targetPos += size;
			} else if (type === 2) {
				const byte = patch[dataPos++];
				targetWin.fill(byte, targetPos, targetPos + size);
				targetPos += size;
			} else if (type === 3) {
				const here = targetPos + srcSegLen;
				const addr = decodeAddr(here, mode, addrRef);
				if (addr < srcSegLen) {
					const srcBase = winInd & VCD_SOURCE ? rom : outChunks[outChunks.length - 1] ?? rom;
					const abs = srcSegPos + addr;
					targetWin.set(srcBase.subarray(abs, abs + size), targetPos);
					targetPos += size;
				} else {
					let tIdx = addr - srcSegLen;
					for (let k = 0; k < size; k++) targetWin[targetPos++] = targetWin[tIdx++];
				}
			}
		};
		while (instRef.p < instEnd) {
			const entry = DEFAULT_VCD_TABLE[patch[instRef.p++]];
			if (!entry) throw new PatchError("Invalid VCDIFF instruction code.");
			execInst(entry[0], entry[1], entry[2]);
			execInst(entry[3], entry[4], entry[5]);
		}
		if (expectedAdler !== null) {
			checkedAdler = true;
			if (!ignoreChecksum && adler32(targetWin) !== expectedAdler) throw new PatchError("xdelta output checksum (Adler-32) mismatch.");
		}
		outChunks.push(targetWin);
	}
	const totalLen = outChunks.reduce((acc, c) => acc + c.length, 0);
	const output = new Uint8Array(totalLen);
	let off = 0;
	for (const chunk of outChunks) {
		output.set(chunk, off);
		off += chunk.length;
	}
	return {
		format: "xdelta",
		checks: checkedAdler ? [{
			label: "Output (Adler-32)",
			outcome: ignoreChecksum ? "skipped" : "passed"
		}] : [],
		output
	};
}
function extractJmpExpectedCrc(text) {
	for (const rawLine of text.split(/\r?\n/)) {
		const trimmed = rawLine.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		if (/^version\s*=/i.test(trimmed)) {
			const m = trimmed.match(/\{([0-9a-fA-F]{8})\}/);
			if (m) return parseInt(m[1], 16) >>> 0;
		}
	}
	return null;
}
function parseHexPattern(hexStr, lineNo) {
	const compact = hexStr.replace(/\s+/g, "");
	if (compact.length === 0 || compact.length % 2 !== 0) throw new PatchError(`Invalid hex data in JMP patch (line ${lineNo}).`);
	const out = new Array(compact.length / 2);
	for (let i = 0; i < compact.length; i += 2) {
		const pair = compact.slice(i, i + 2);
		if (pair === "??" || pair === "**") out[i >> 1] = {
			wildcard: true,
			value: 0
		};
		else if (/^[0-9a-fA-F]{2}$/.test(pair)) out[i >> 1] = {
			wildcard: false,
			value: parseInt(pair, 16)
		};
		else throw new PatchError(`Invalid hex byte "${pair}" in JMP patch (line ${lineNo}).`);
	}
	return out;
}
function parseConcreteHex(hexStr, lineNo) {
	const compact = hexStr.replace(/\s+/g, "");
	if (compact.length === 0 || compact.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(compact)) throw new PatchError(`Invalid hex bytes in JMP patch (line ${lineNo}).`);
	const bytes = new Uint8Array(compact.length / 2);
	for (let i = 0; i < compact.length; i += 2) bytes[i >> 1] = parseInt(compact.slice(i, i + 2), 16);
	return bytes;
}
function findPatternIndex(haystack, pattern) {
	const pLen = pattern.length;
	if (pLen === 0 || pLen > haystack.length) return -1;
	let anchorIdx = -1;
	for (let i = 0; i < pLen; i++) if (!pattern[i].wildcard) {
		anchorIdx = i;
		break;
	}
	if (anchorIdx === -1) return 0;
	const anchorVal = pattern[anchorIdx].value;
	const limit = haystack.length - pLen;
	for (let pos = 0; pos <= limit; pos++) {
		if (haystack[pos + anchorIdx] !== anchorVal) continue;
		let matched = true;
		for (let j = 0; j < pLen; j++) if (!pattern[j].wildcard && haystack[pos + j] !== pattern[j].value) {
			matched = false;
			break;
		}
		if (matched) return pos;
	}
	return -1;
}
function applyJmp(patch, rom, ignoreChecksum) {
	if (patch.length === 0) throw new PatchError("Patch file is too small or corrupted.");
	let text = new TextDecoder("utf-8").decode(patch);
	if (text.charCodeAt(0) === 65279) text = text.slice(1);
	const expectedCrc = extractJmpExpectedCrc(text);
	const checks = [];
	if (expectedCrc !== null) {
		if (!ignoreChecksum && crc32Bytes(rom) !== expectedCrc) throw new PatchError("ROM is not compatible with this patch.");
		checks.push({
			label: "Source ROM (CRC32)",
			outcome: ignoreChecksum ? "skipped" : "passed"
		});
	}
	const out = new GrowableBuffer(rom);
	const lines = text.split(/\r?\n/);
	let pendingSearch = null;
	let recordsApplied = 0;
	for (let idx = 0; idx < lines.length; idx++) {
		const lineNo = idx + 1;
		let line = lines[idx];
		const commentPos = line.indexOf("#");
		if (commentPos !== -1) line = line.slice(0, commentPos);
		line = line.trim();
		if (!line) continue;
		if (/^[a-zA-Z][a-zA-Z0-9_-]*\s*=/.test(line)) {
			if (pendingSearch) throw new PatchError(`Incomplete search/replace block in JMP patch (line ${pendingSearch.lineNo}).`);
			continue;
		}
		const colonIdx = line.indexOf(":");
		if (colonIdx !== -1) {
			if (pendingSearch) throw new PatchError(`Incomplete search/replace block in JMP patch (line ${pendingSearch.lineNo}).`);
			const targetToken = line.slice(0, colonIdx).trim();
			const hexPayload = line.slice(colonIdx + 1).trim();
			if (/^append$/i.test(targetToken)) {
				const bytes = parseConcreteHex(hexPayload, lineNo);
				out.writeAt(out.length, bytes);
				recordsApplied++;
				continue;
			}
			const offsetHex = targetToken.replace(/^0x/i, "");
			if (!/^[0-9a-fA-F]+$/.test(offsetHex)) throw new PatchError(`Invalid offset "${targetToken}" in JMP patch (line ${lineNo}).`);
			const offset = parseInt(offsetHex, 16);
			if (!Number.isFinite(offset) || offset < 0) throw new PatchError(`Invalid offset "${targetToken}" in JMP patch (line ${lineNo}).`);
			const replacePattern = parseHexPattern(hexPayload, lineNo);
			const existing = out.readSlice(offset, replacePattern.length);
			const patched = new Uint8Array(replacePattern.length);
			for (let i = 0; i < replacePattern.length; i++) patched[i] = replacePattern[i].wildcard ? i < existing.length ? existing[i] : 0 : replacePattern[i].value;
			out.writeAt(offset, patched);
			recordsApplied++;
			continue;
		}
		const pattern = parseHexPattern(line, lineNo);
		if (!pendingSearch) pendingSearch = {
			pattern,
			lineNo
		};
		else {
			const searchPattern = pendingSearch.pattern;
			if (pattern.length !== searchPattern.length) throw new PatchError(`Search/replace byte lengths do not match in JMP patch (lines ${pendingSearch.lineNo}–${lineNo}).`);
			const currentBytes = out.readSlice(0, out.length);
			const matchOffset = findPatternIndex(currentBytes, searchPattern);
			if (matchOffset === -1) throw new PatchError(`Search pattern not found in ROM (JMP patch line ${pendingSearch.lineNo}).`);
			const patched = new Uint8Array(pattern.length);
			for (let i = 0; i < pattern.length; i++) patched[i] = pattern[i].wildcard ? currentBytes[matchOffset + i] : pattern[i].value;
			out.writeAt(matchOffset, patched);
			pendingSearch = null;
			recordsApplied++;
		}
	}
	if (pendingSearch) throw new PatchError(`Incomplete search/replace block in JMP patch (line ${pendingSearch.lineNo}).`);
	if (recordsApplied === 0) throw new PatchError("Not a valid JMP patch (no patch records found).");
	return {
		format: "JMP",
		checks,
		output: out.toUint8Array()
	};
}
async function applyRomPatch(romFile, patchFile, ignoreChecksum = false) {
	const ext = getExtension(patchFile.name);
	const patchBytes = new Uint8Array(await patchFile.arrayBuffer());
	const romBytes = new Uint8Array(await romFile.arrayBuffer());
	switch (ext) {
		case "ips":
		case "ips32": return applyIps(patchBytes, romBytes);
		case "ebp": return applyIps(patchBytes, romBytes, "EBP");
		case "bps": return applyBps(patchBytes, romBytes, ignoreChecksum);
		case "ups": return applyUps(patchBytes, romBytes, ignoreChecksum);
		case "ppf": return applyPpf(patchBytes, romBytes, ignoreChecksum);
		case "aps": return applyAps(patchBytes, romBytes, ignoreChecksum);
		case "dps": return applyDps(patchBytes, romBytes, ignoreChecksum);
		case "jmp": return applyJmp(patchBytes, romBytes, ignoreChecksum);
		case "xdelta":
		case "xdelta3":
		case "xd":
		case "vcdiff": return applyXdelta(patchBytes, romBytes, ignoreChecksum);
		default: throw new PatchError(`Unsupported patch format: .${ext}`);
	}
}
// src/tabs/PatcherTab.tsx
var PatcherTab = () => {
	const { settings, t, showError, showSaved } = useApp();
	const [romFile, setRomFile] = (0, import_react.useState)(null);
	const [patchFile, setPatchFile] = (0, import_react.useState)(null);
	const [compatibility, setCompatibility] = (0, import_react.useState)("unverifiable");
	const [checkingCompat, setCheckingCompat] = (0, import_react.useState)(false);
	const [running, setRunning] = (0, import_react.useState)(false);
	const [result, setResult] = (0, import_react.useState)(null);
	const romInputRef = (0, import_react.useRef)(null);
	const patchInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		let active = true;
		if (!romFile || !patchFile) {
			setCompatibility("unverifiable");
			setCheckingCompat(false);
			return;
		}
		setCheckingCompat(true);
		verifyPatchCompatibility(patchFile, romFile).then((res) => {
			if (active) {
				setCompatibility(res);
				setCheckingCompat(false);
			}
		});
		return () => {
			active = false;
		};
	}, [romFile, patchFile]);
	const assignDropped = (files) => {
		for (const f of files) if (isSupportedPatch(f.name)) setPatchFile(f);
		else setRomFile(f);
		setResult(null);
	};
	const handleApplyPatch = async () => {
		if (!romFile || !patchFile || !isSupportedPatch(patchFile.name)) return;
		setRunning(true);
		setResult(null);
		const start = performance.now();
		try {
			const report = await applyRomPatch(romFile, patchFile, settings.ignoreChecksum);
			const durationSec = ((performance.now() - start) / 1e3).toFixed(2);
			const ext = getExtension(romFile.name);
			const stem = getStem(romFile.name);
			const filename = ext ? `${stem}_patched.${ext}` : `${stem}_patched`;
			const blob = new Blob([report.output.buffer], { type: "application/octet-stream" });
			const saved = await downloadBlobAsync(blob, filename);
			setResult({
				report,
				blob,
				filename,
				durationSec
			});
			showSaved(saved.savedPath || filename, blob, `${durationSec}s`);
		} catch (err) {
			showError(err instanceof Error ? err.message : String(err));
		} finally {
			setRunning(false);
		}
	};
	const patchFormat = patchFile ? getPatchFormatName(patchFile.name) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-full flex-col justify-between gap-4 p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex-1 space-y-4 overflow-y-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DragDropZone, {
					hintText: t("dragDropHintRom"),
					compact: true,
					onFilesDropped: (files) => {
						if (files.length === 1) {
							setRomFile(files[0]);
							setResult(null);
						} else assignDropped(files);
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "m3-card glass-refract-rim flex flex-col items-center gap-2.5 p-5 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold uppercase tracking-wide opacity-75",
								children: t("romFile")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "max-w-full truncate text-base font-medium",
								children: romFile ? romFile.name : t("errNoFileSelected")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: romInputRef,
								type: "file",
								className: "hidden",
								onChange: (e) => {
									const f = e.target.files?.[0];
									if (f) {
										setRomFile(f);
										setResult(null);
									}
									e.target.value = "";
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: running,
								onClick: () => romInputRef.current?.click(),
								className: "m3-filled-btn mt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderOpen, { className: "h-4 w-4" }), t("btnBrowseRom")]
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DragDropZone, {
					hintText: t("dragDropHintPatch"),
					compact: true,
					onFilesDropped: (files) => {
						if (files.length === 1) {
							setPatchFile(files[0]);
							setResult(null);
						} else assignDropped(files);
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "m3-card glass-refract-rim flex flex-col items-center gap-2.5 p-5 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold uppercase tracking-wide opacity-75",
								children: t("patchFile")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex max-w-full flex-wrap items-center justify-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "max-w-full truncate text-base font-medium",
									children: patchFile ? patchFile.name : t("errNoPatchSelected")
								}), patchFile && (patchFormat ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono-plex text-xs font-semibold",
									style: { color: "var(--md-primary)" },
									children: ["· ", patchFormat]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-medium",
									style: { color: "var(--md-error)" },
									children: ["· ", t("errUnsupportedPatch")]
								}))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: patchInputRef,
								type: "file",
								accept: ".ips,.ips32,.ups,.bps,.ppf,.aps,.ebp,.dps,.jmp,.xdelta,.xdelta3,.xd,.vcdiff",
								className: "hidden",
								onChange: (e) => {
									const f = e.target.files?.[0];
									if (f) {
										setPatchFile(f);
										setResult(null);
									}
									e.target.value = "";
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: running,
								onClick: () => patchInputRef.current?.click(),
								className: "m3-filled-btn mt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileCodeCorner, { className: "h-4 w-4" }), t("btnBrowsePatch")]
							})
						]
					})
				}),
				romFile && patchFile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: checkingCompat ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-2 py-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-4 w-4 animate-spin rounded-full border-2 border-t-transparent",
						style: {
							borderColor: "var(--md-primary)",
							borderTopColor: "transparent"
						}
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("patchCompatibilityChecking") })]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 rounded-2xl border p-3.5 text-sm backdrop-blur-xl",
					style: compatibility === "compatible" ? {
						backgroundColor: "color-mix(in srgb, var(--md-success) 14%, transparent)",
						borderColor: "color-mix(in srgb, var(--md-success) 40%, transparent)",
						color: "var(--md-success)"
					} : compatibility === "incompatible" ? {
						backgroundColor: "color-mix(in srgb, var(--md-warning) 14%, transparent)",
						borderColor: "color-mix(in srgb, var(--md-warning) 40%, transparent)",
						color: "var(--md-warning)"
					} : {
						background: "var(--glass-bg)",
						borderColor: "var(--glass-border)",
						color: "var(--md-on-surface-variant)"
					},
					children: [
						compatibility === "compatible" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5 shrink-0" }),
						compatibility === "incompatible" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleExclamationPoint, { className: "h-5 w-5 shrink-0" }),
						compatibility === "unverifiable" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-5 w-5 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: compatibility === "compatible" ? t("patchCompatibilityCompatible") : compatibility === "incompatible" ? t("patchCompatibilityIncompatible") : t("patchCompatibilityUnverifiable")
						})
					]
				}) }),
				running && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "m3-progress-track",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "m3-progress-indeterminate" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-sm",
						style: { color: "var(--md-on-surface-variant)" },
						children: t("statusPatching")
					})]
				}),
				!running && result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-sm font-medium tabular-nums",
						style: { color: "var(--md-success)" },
						children: t("doneInSeconds", { seconds: result.durationSec })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card glass-refract-rim p-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold",
								children: t("patchReportFormat", { format: result.report.format })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void downloadBlobAsync(result.blob, result.filename),
								className: "m3-outlined-btn !min-h-[38px] !py-1 !px-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), t("btnDownload")]
							})]
						}), result.report.checks.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs",
							style: { color: "var(--md-on-surface-variant)" },
							children: t("patchReportNoChecksums")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-1.5 pt-1",
							children: result.report.checks.map((chk) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [chk.outcome === "passed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "h-4 w-4",
										style: { color: "var(--md-success)" }
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleMinus, {
										className: "h-4 w-4",
										style: { color: "var(--md-on-surface-variant)" }
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: chk.label })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: chk.outcome === "passed" ? "var(--md-success)" : "var(--md-on-surface-variant)" },
									children: chk.outcome === "passed" ? t("checkOutcomePassed") : t("checkOutcomeSkipped")
								})]
							}, chk.label))
						})]
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex justify-center pb-2",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled: running || !romFile || !patchFile || !patchFormat,
				onClick: handleApplyPatch,
				className: "m3-filled-btn",
				children: t("btnPatch")
			})
		})]
	});
};
// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	1,
	1,
	1,
	1,
	2,
	2,
	2,
	2,
	3,
	3,
	3,
	3,
	4,
	4,
	4,
	4,
	5,
	5,
	5,
	5,
	0,
	0,
	0,
	0
]);
var fdeb = new u8([
	0,
	0,
	0,
	0,
	1,
	1,
	2,
	2,
	3,
	3,
	4,
	4,
	5,
	5,
	6,
	6,
	7,
	7,
	8,
	8,
	9,
	9,
	10,
	10,
	11,
	11,
	12,
	12,
	13,
	13,
	0,
	0
]);
var clim = new u8([
	16,
	17,
	18,
	0,
	8,
	7,
	9,
	6,
	10,
	5,
	11,
	4,
	12,
	3,
	13,
	2,
	14,
	1,
	15
]);
var freb = function(eb, start) {
	var b = new u16(31);
	for (var i = 0; i < 31; ++i) b[i] = start += 1 << eb[i - 1];
	var r = new i32(b[30]);
	for (var i = 1; i < 30; ++i) for (var j = b[i]; j < b[i + 1]; ++j) r[j] = j - b[i] << 5 | i;
	return {
		b,
		r
	};
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (var i = 0; i < 32768; ++i) {
	var x = (i & 43690) >> 1 | (i & 21845) << 1;
	x = (x & 52428) >> 2 | (x & 13107) << 2;
	x = (x & 61680) >> 4 | (x & 3855) << 4;
	rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var hMap = (function(cd, mb, r) {
	var s = cd.length;
	var i = 0;
	var l = new u16(mb);
	for (; i < s; ++i) if (cd[i]) ++l[cd[i] - 1];
	var le = new u16(mb);
	for (i = 1; i < mb; ++i) le[i] = le[i - 1] + l[i - 1] << 1;
	var co;
	if (r) {
		co = new u16(1 << mb);
		var rvb = 15 - mb;
		for (i = 0; i < s; ++i) if (cd[i]) {
			var sv = i << 4 | cd[i];
			var r_1 = mb - cd[i];
			var v = le[cd[i] - 1]++ << r_1;
			for (var m = v | (1 << r_1) - 1; v <= m; ++v) co[rev[v] >> rvb] = sv;
		}
	} else {
		co = new u16(s);
		for (i = 0; i < s; ++i) if (cd[i]) co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
	}
	return co;
});
var flt = new u8(288);
for (var i = 0; i < 144; ++i) flt[i] = 8;
for (var i = 144; i < 256; ++i) flt[i] = 9;
for (var i = 256; i < 280; ++i) flt[i] = 7;
for (var i = 280; i < 288; ++i) flt[i] = 8;
var fdt = new u8(32);
for (var i = 0; i < 32; ++i) fdt[i] = 5;
var flm = /*#__PURE__*/ hMap(flt, 9, 0);
var flrm = /*#__PURE__*/ hMap(flt, 9, 1);
var fdm = /*#__PURE__*/ hMap(fdt, 5, 0);
var fdrm = /*#__PURE__*/ hMap(fdt, 5, 1);
var max = function(a) {
	var m = a[0];
	for (var i = 1; i < a.length; ++i) if (a[i] > m) m = a[i];
	return m;
};
var bits = function(d, p, m) {
	var o = p / 8 | 0;
	return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
	var o = p / 8 | 0;
	return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
	return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
	if (s == null || s < 0) s = 0;
	if (e == null || e > v.length) e = v.length;
	return new u8(v.subarray(s, e));
};
var ec = [
	"unexpected EOF",
	"invalid block type",
	"invalid length/literal",
	"invalid distance",
	"stream finished",
	"no stream handler",
	,
	"no callback",
	"invalid UTF-8 data",
	"invalid extra field",
	"date not in range 1980-2099",
	"filename too long",
	"stream finishing",
	"invalid zip data",
	"comment too long"
];
var err = function(ind, msg, nt) {
	var e = new Error(msg || ec[ind]);
	e.code = ind;
	if (Error.captureStackTrace) Error.captureStackTrace(e, err);
	if (!nt) throw e;
	return e;
};
var inflt = function(dat, st, buf, dict) {
	var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
	var noBuf = !buf, fst = st.i;
	var resize = noBuf || fst != 2;
	var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
	if (!sl || final && !lm) return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
	if (noBuf) buf = new u8(sl * 3);
	var cbuf = function(l) {
		var bl = buf.length;
		if (l > bl) {
			var nbuf = new u8(Math.max(bl * 2, l));
			nbuf.set(buf);
			buf = nbuf;
		}
	};
	do {
		if (!lm) {
			final = bits(dat, pos, 1);
			var type = bits(dat, pos + 1, 3);
			pos += 3;
			if (!type) {
				var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
				if (t > sl) {
					if (fst) err(0);
					break;
				}
				if (resize) cbuf(bt + l);
				buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
				st.b = bt += l, st.p = pos = t * 8, st.f = final;
				continue;
			} else if (type == 1) lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
			else if (type == 2) {
				var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
				var tl = hLit + bits(dat, pos + 5, 31) + 1;
				pos += 14;
				var ldt = new u8(tl);
				var clt = new u8(19);
				for (var i = 0; i < hcLen; ++i) clt[clim[i]] = bits(dat, pos + i * 3, 7);
				pos += hcLen * 3;
				var clb = max(clt), clbmsk = (1 << clb) - 1;
				var clm = hMap(clt, clb, 1);
				for (var i = 0; i < tl;) {
					var r = clm[bits(dat, pos, clbmsk)];
					pos += r & 15;
					var s = r >> 4;
					if (s < 16) ldt[i++] = s;
					else {
						var c = 0, n = 0;
						if (s == 16) n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i - 1];
						else if (s == 17) n = 3 + bits(dat, pos, 7), pos += 3;
						else if (s == 18) n = 11 + bits(dat, pos, 127), pos += 7;
						while (n--) ldt[i++] = c;
					}
				}
				var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
				lbt = max(lt);
				dbt = max(dt);
				lm = hMap(lt, lbt, 1);
				dm = hMap(dt, dbt, 1);
			} else err(1);
			if (pos > tbts) {
				if (fst) err(0);
				break;
			}
		}
		if (resize) cbuf(bt + 131072);
		var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
		var lpos = pos;
		for (;; lpos = pos) {
			var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
			pos += c & 15;
			if (pos > tbts) {
				if (fst) err(0);
				break;
			}
			if (!c) err(2);
			if (sym < 256) buf[bt++] = sym;
			else if (sym == 256) {
				lpos = pos, lm = null;
				break;
			} else {
				var add = sym - 254;
				if (sym > 264) {
					var i = sym - 257, b = fleb[i];
					add = bits(dat, pos, (1 << b) - 1) + fl[i];
					pos += b;
				}
				var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
				if (!d) err(3);
				pos += d & 15;
				var dt = fd[dsym];
				if (dsym > 3) {
					var b = fdeb[dsym];
					dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
				}
				if (pos > tbts) {
					if (fst) err(0);
					break;
				}
				if (resize) cbuf(bt + 131072);
				var end = bt + add;
				if (bt < dt) {
					var shift = dl - dt, dend = Math.min(dt, end);
					if (shift + bt < 0) err(3);
					for (; bt < dend; ++bt) buf[bt] = dict[shift + bt];
				}
				for (; bt < end; ++bt) buf[bt] = buf[bt - dt];
			}
		}
		st.l = lm, st.p = lpos, st.b = bt, st.f = final;
		if (lm) final = 1, st.m = lbt, st.d = dm, st.n = dbt;
	} while (!final && (resize || bt < buf.length));
	return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var wbits = function(d, p, v) {
	v <<= p & 7;
	var o = p / 8 | 0;
	d[o] |= v;
	d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
	v <<= p & 7;
	var o = p / 8 | 0;
	d[o] |= v;
	d[o + 1] |= v >> 8;
	d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
	var t = [];
	for (var i = 0; i < d.length; ++i) if (d[i]) t.push({
		s: i,
		f: d[i]
	});
	var s = t.length;
	var t2 = t.slice();
	if (s <= 1) {
		var c = s && t[0].s;
		var v = new u8(c + 1);
		v[c] = 1;
		return {
			t: v,
			l: 1
		};
	}
	t.sort(function(a, b) {
		return a.f - b.f;
	});
	t.push({
		s: -1,
		f: 25001
	});
	var l = t[0], r = t[1], i0 = 0, i1 = 1, i2 = 2;
	t[0] = {
		s: -1,
		f: l.f + r.f,
		l,
		r
	};
	while (i1 != s - 1) {
		l = t[t[i0].f < t[i2].f ? i0++ : i2++];
		r = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
		t[i1++] = {
			s: -1,
			f: l.f + r.f,
			l,
			r
		};
	}
	var maxSym = t2[0].s;
	for (var i = 1; i < s; ++i) if (t2[i].s > maxSym) maxSym = t2[i].s;
	var tr = new u16(maxSym + 1);
	var mbt = ln(t[i1 - 1], tr, 0);
	if (mbt > mb) {
		var i = 0, dt = 0;
		var lft = mbt - mb, cst = 1 << lft;
		t2.sort(function(a, b) {
			return tr[b.s] - tr[a.s] || a.f - b.f;
		});
		for (; i < s; ++i) {
			var i2_1 = t2[i].s;
			if (tr[i2_1] > mb) {
				dt += cst - (1 << mbt - tr[i2_1]);
				tr[i2_1] = mb;
			} else break;
		}
		dt >>= lft;
		while (dt > 0) {
			var i2_2 = t2[i].s;
			if (tr[i2_2] < mb) dt -= 1 << mb - tr[i2_2]++ - 1;
			else ++i;
		}
		for (; i >= 0 && dt; --i) {
			var i2_3 = t2[i].s;
			if (tr[i2_3] == mb) {
				--tr[i2_3];
				++dt;
			}
		}
		mbt = mb;
	}
	return {
		t: new u8(tr),
		l: mbt
	};
};
var ln = function(n, l, d) {
	return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
	var s = c.length;
	while (s && !c[--s]);
	var cl = new u16(++s);
	var cli = 0, cln = c[0], cls = 1;
	var w = function(v) {
		cl[cli++] = v;
	};
	for (var i = 1; i <= s; ++i) if (c[i] == cln && i != s) ++cls;
	else {
		if (!cln && cls > 2) {
			for (; cls > 138; cls -= 138) w(32754);
			if (cls > 2) {
				w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
				cls = 0;
			}
		} else if (cls > 3) {
			w(cln), --cls;
			for (; cls > 6; cls -= 6) w(8304);
			if (cls > 2) w(cls - 3 << 5 | 8208), cls = 0;
		}
		while (cls--) w(cln);
		cls = 1;
		cln = c[i];
	}
	return {
		c: cl.subarray(0, cli),
		n: s
	};
};
var clen = function(cf, cl) {
	var l = 0;
	for (var i = 0; i < cl.length; ++i) l += cf[i] * cl[i];
	return l;
};
var wfblk = function(out, pos, dat) {
	var s = dat.length;
	var o = shft(pos + 2);
	out[o] = s;
	out[o + 1] = s >> 8;
	out[o + 2] = out[o] ^ 255;
	out[o + 3] = out[o + 1] ^ 255;
	for (var i = 0; i < s; ++i) out[o + i + 4] = dat[i];
	return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
	wbits(out, p++, final);
	++lf[256];
	var _a = hTree(lf, 15), dlt = _a.t, mlb = _a.l;
	var _b = hTree(df, 15), ddt = _b.t, mdb = _b.l;
	var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
	var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
	var lcfreq = new u16(19);
	for (var i = 0; i < lclt.length; ++i) ++lcfreq[lclt[i] & 31];
	for (var i = 0; i < lcdt.length; ++i) ++lcfreq[lcdt[i] & 31];
	var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
	var nlcc = 19;
	for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc);
	var flen = bl + 5 << 3;
	var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
	var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
	if (bs >= 0 && flen <= ftlen && flen <= dtlen) return wfblk(out, p, dat.subarray(bs, bs + bl));
	var lm, ll, dm, dl;
	wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
	if (dtlen < ftlen) {
		lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
		var llm = hMap(lct, mlcb, 0);
		wbits(out, p, nlc - 257);
		wbits(out, p + 5, ndc - 1);
		wbits(out, p + 10, nlcc - 4);
		p += 14;
		for (var i = 0; i < nlcc; ++i) wbits(out, p + 3 * i, lct[clim[i]]);
		p += 3 * nlcc;
		var lcts = [lclt, lcdt];
		for (var it = 0; it < 2; ++it) {
			var clct = lcts[it];
			for (var i = 0; i < clct.length; ++i) {
				var len = clct[i] & 31;
				wbits(out, p, llm[len]), p += lct[len];
				if (len > 15) wbits(out, p, clct[i] >> 5 & 127), p += clct[i] >> 12;
			}
		}
	} else lm = flm, ll = flt, dm = fdm, dl = fdt;
	for (var i = 0; i < li; ++i) {
		var sym = syms[i];
		if (sym > 255) {
			var len = sym >> 18 & 31;
			wbits16(out, p, lm[len + 257]), p += ll[len + 257];
			if (len > 7) wbits(out, p, sym >> 23 & 31), p += fleb[len];
			var dst = sym & 31;
			wbits16(out, p, dm[dst]), p += dl[dst];
			if (dst > 3) wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
		} else wbits16(out, p, lm[sym]), p += ll[sym];
	}
	wbits16(out, p, lm[256]);
	return p + ll[256];
};
var deo = /*#__PURE__*/ new i32([
	65540,
	131080,
	131088,
	131104,
	262176,
	1048704,
	1048832,
	2114560,
	2117632
]);
var et = /*#__PURE__*/ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
	var s = st.z == null ? dat.length : st.z;
	var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
	var w = o.subarray(pre, o.length - post);
	var lst = st.l;
	var pos = (st.r || 0) & 7, wi = st.w || 0;
	if (lvl) {
		if (pos) w[0] = st.r >> 3;
		var opt = deo[lvl - 1];
		var n = opt >> 13, c = opt & 8191;
		var msk_1 = (1 << plvl) - 1;
		var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
		var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
		var hsh = function(i) {
			return (dat[i] ^ dat[i + 1] << bs1_1 ^ dat[i + 2] << bs2_1) & msk_1;
		};
		var syms = new i32(25e3);
		var lf = new u16(288), df = new u16(32);
		var lc_1 = 0, eb = 0, i = st.i || 0, li = 0, bs = wi;
		for (; i + 2 < s; ++i) {
			var hv = hsh(i);
			var imod = i & 32767, pimod = head[hv];
			prev[imod] = pimod;
			head[hv] = imod;
			if (wi <= i) {
				var rem = s - i;
				if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
					pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i - bs, pos);
					li = lc_1 = eb = 0, bs = i;
					for (var j = 0; j < 286; ++j) lf[j] = 0;
					for (var j = 0; j < 30; ++j) df[j] = 0;
				}
				var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
				if (rem > 2 && hv == hsh(i - dif)) {
					var maxn = Math.min(n, rem) - 1;
					var maxd = Math.min(32767, i);
					var ml = Math.min(258, rem);
					while (dif <= maxd && --ch_1 && imod != pimod) {
						if (dat[i + l] == dat[i + l - dif]) {
							var nl = 0;
							for (; nl < ml && dat[i + nl] == dat[i + nl - dif]; ++nl);
							if (nl > l) {
								l = nl, d = dif;
								if (nl > maxn) break;
								var mmd = Math.min(dif, nl - 2);
								var md = 0;
								for (var j = 0; j < mmd; ++j) {
									var ti = i - dif + j & 32767;
									var cd = ti - prev[ti] & 32767;
									if (cd > md) md = cd, pimod = ti;
								}
							}
						}
						imod = pimod, pimod = prev[imod];
						dif += imod - pimod & 32767;
					}
				}
				if (d) {
					syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
					var lin = revfl[l] & 31, din = revfd[d] & 31;
					eb += fleb[lin] + fdeb[din];
					++lf[257 + lin];
					++df[din];
					wi = i + l;
					++lc_1;
				} else {
					syms[li++] = dat[i];
					++lf[dat[i]];
				}
			}
		}
		for (i = Math.max(i, wi); i < s; ++i) {
			syms[li++] = dat[i];
			++lf[dat[i]];
		}
		pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i - bs, pos);
		if (!lst) {
			st.r = pos & 7 | w[pos / 8 | 0] << 3;
			pos -= 7;
			st.h = head, st.p = prev, st.i = i;
		}
	} else {
		var z = Math.max(s, wi + lst);
		for (var i = wi; i < z; i += 65535) {
			var e = i + 65535;
			if (e >= s) {
				w[pos / 8 | 0] = lst;
				e = s;
			}
			pos = wfblk(w, pos + 1, dat.subarray(i, e));
		}
		st.i = s;
	}
	return slc(o, 0, pre + shft(pos) + post);
};
var crct = /*#__PURE__*/ (function() {
	var t = /* @__PURE__ */ new Int32Array(256);
	for (var i = 0; i < 256; ++i) {
		var c = i, k = 9;
		while (--k) c = (c & 1 && -306674912) ^ c >>> 1;
		t[i] = c;
	}
	return t;
})();
var crc = function() {
	var c = -1;
	return {
		p: function(d) {
			var cr = c;
			for (var i = 0; i < d.length; ++i) cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
			c = cr;
		},
		d: function() {
			return ~c;
		}
	};
};
var dopt = function(dat, opt, pre, post, st) {
	if (!st) {
		st = { l: 1 };
		if (opt.dictionary) {
			var dict = opt.dictionary.subarray(-32768);
			var newDat = new u8(dict.length + dat.length);
			newDat.set(dict);
			newDat.set(dat, dict.length);
			dat = newDat;
			st.w = dict.length;
		}
	}
	return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a, b) {
	var o = {};
	for (var k in a) o[k] = a[k];
	for (var k in b) o[k] = b[k];
	return o;
};
var wbytes = function(d, b, v) {
	for (; v; ++b) d[b] = v, v >>>= 8;
};
var wbytes8 = function(d, b, v) {
	for (; v; ++b) v -= d[b] = v % 256, v /= 256;
};
/**
* Compresses data with DEFLATE without any wrapper
* @param data The data to compress
* @param opts The compression options
* @returns The deflated version of the data
*/
function deflateSync(data, opts) {
	return dopt(data, opts || {}, 0, 0);
}
function inflateSync(data, opts) {
	return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var fltn = function(d, p, t, o) {
	for (var k in d) {
		var val = d[k], n = p + k, op = o;
		if (Array.isArray(val)) op = mrg(o, val[1]), val = val[0];
		if (ArrayBuffer.isView(val)) t[n] = [val, op];
		else {
			t[n += "/"] = [new u8(0), op];
			fltn(val, n, t, o);
		}
	}
};
var te = typeof TextEncoder != "undefined" && /*#__PURE__*/ new TextEncoder();
var td = typeof TextDecoder != "undefined" && /*#__PURE__*/ new TextDecoder();
try {
	td.decode(et, { stream: true });
} catch (e) {}
/**
* Converts a string into a Uint8Array for use with compression/decompression methods
* @param str The string to encode
* @param latin1 Whether or not to interpret the data as Latin-1. This should
*               not need to be true unless decoding a binary string.
* @returns The string encoded in UTF-8/Latin-1 binary
*/
function strToU8(str, latin1) {
	if (latin1) {
		var ar_1 = new u8(str.length);
		for (var i = 0; i < str.length; ++i) ar_1[i] = str.charCodeAt(i);
		return ar_1;
	}
	if (te) return te.encode(str);
	var l = str.length;
	var ar = new u8(str.length + (str.length >> 1));
	var ai = 0;
	var w = function(v) {
		ar[ai++] = v;
	};
	for (var i = 0; i < l; ++i) {
		if (ai + 5 > ar.length) {
			var n = new u8(ai + 8 + (l - i << 1));
			n.set(ar);
			ar = n;
		}
		var c = str.charCodeAt(i);
		if (c < 128 || latin1) w(c);
		else if (c < 2048) w(192 | c >> 6), w(128 | c & 63);
		else if (c > 55295 && c < 57344) c = 65536 + ((c & 1023) << 10) | str.charCodeAt(++i) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
		else w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
	}
	return slc(ar, 0, ai);
}
var exfl = function(ex) {
	var le = 0;
	if (ex) for (var k in ex) {
		var l = ex[k].length;
		le += l + 4;
	}
	if (le > 65535) err(9);
	return le;
};
var z64es = function(su, sc, lh) {
	return Math.max(su, sc, lh) > 0xffffffff ? lh < 0 ? 20 : 28 : 0;
};
var wzh = function(d, b, f, fn, u, c, ce, co) {
	var fl = fn.length, col = co && co.length;
	var ex = f.extra, su = f.size;
	if (ex && ex[1]) err(9);
	wbytes(d, b, ce >= 0 ? 33639248 : 67324752), b += 4;
	if (ce >= 0) d[b++] = 20, d[b++] = f.os;
	d[b] = 20, b += 2;
	d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
	d[b++] = f.compression, d[b++] = f.compression >> 8;
	var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
	if (y < 0 || y > 119) err(10);
	wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
	if (c >= 0) {
		var z64s = z64es(su, c, ce);
		if (z64s) {
			var z64e = new u8(z64s - 4);
			ex = mrg(ex || {}, { 1: z64e });
			wbytes8(z64e, 0, su);
			wbytes8(z64e, 8, c);
			if (ce >= 0) {
				wbytes8(z64e, 16, ce);
				ce = 0xffffffff;
			}
			su = c = 0xffffffff;
		}
		wbytes(d, b, f.crc);
		wbytes(d, b + 4, c);
		wbytes(d, b + 8, su);
	}
	wbytes(d, b + 12, fl);
	wbytes(d, b + 14, exfl(ex)), b += 16;
	if (ce >= 0) {
		wbytes(d, b, col);
		wbytes(d, b + 6, f.attrs);
		wbytes(d, b + 10, ce), b += 14;
	}
	d.set(fn, b);
	b += fl;
	for (var k in ex) {
		var exf = ex[k], l = exf.length;
		wbytes(d, b, +k);
		wbytes(d, b + 2, l);
		d.set(exf, b + 4), b += 4 + l;
	}
	if (col) d.set(co, b), b += col;
	return b;
};
var zfl = function(c, e) {
	return c > 65535 || e > 0xffffffff ? 98 : 22;
};
var wzf = function(o, b, p, c, d, e) {
	if (c > 65535 || e > 0xffffffff) {
		wbytes(o, b, 0x6064b50);
		o[b + 4] = 44;
		o[b + 12] = o[b + 14] = 45;
		wbytes8(o, b + 24, c);
		wbytes8(o, b + 32, c);
		wbytes8(o, b + 40, d);
		wbytes8(o, b + 48, e);
		wbytes(o, b + 56, 0x7064b50);
		wbytes8(o, b + 64, b + p);
		o[b + 72] = 1;
		c = 65535, d = e = 0xffffffff, b += 76;
	}
	wbytes(o, b, 0x6054b50);
	wbytes(o, b + 8, c);
	wbytes(o, b + 10, c);
	wbytes(o, b + 12, d);
	wbytes(o, b + 16, e);
};
/**
* Synchronously creates a ZIP file. Prefer using `zip` for better performance
* with more than one file.
* @param data The directory structure for the ZIP archive
* @param opts The main options, merged with per-file options
* @returns The generated ZIP archive
*/
function zipSync(data, opts) {
	if (!opts) opts = {};
	var r = Object.create(null);
	var files = [];
	fltn(data, "", r, opts);
	var o = 0;
	var tot = 0;
	for (var fn in r) {
		var _a = r[fn], file = _a[0], p = _a[1];
		var compression = p.level == 0 ? 0 : 8;
		var f = strToU8(fn), s = f.length;
		var com = p.comment, m = com && strToU8(com), ms = m ? m.length : 0;
		var exl = exfl(p.extra);
		if (s > 65535) err(11);
		if (ms > 65535) err(15);
		var d = compression ? deflateSync(file, p) : file, l = d.length;
		var c = crc();
		c.p(file);
		files.push(mrg(p, {
			size: file.length,
			crc: c.d(),
			c: d,
			f,
			m,
			u: s != fn.length || m && com.length != ms,
			o,
			compression
		}));
		var linc = 30 + s + exl + z64es(file.length, l, -1) + l;
		tot += linc + 46 + s + exl + z64es(file.length, l, o) + ms;
		o += linc;
	}
	var out = new u8(tot + zfl(files.length, o)), oe = o, cdl = tot - o;
	for (var i = 0; i < files.length; ++i) {
		var f = files[i];
		out.set(f.c, wzh(out, f.o, f, f.f, f.u, f.c.length, -1));
		o = wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m);
	}
	wzf(out, o, 0, files.length, cdl, oe);
	return out;
}
// src/engines/chd.ts
var CHD_V4_HEADER_SIZE = 108;
var CHDCOMPRESSION_ZLIB = 1;
var MAP_ENTRY_TYPE_COMPRESSED = 1;
var MAP_ENTRY_TYPE_UNCOMPRESSED = 2;
var MAP_ENTRY_TYPE_MINI = 3;
var MAP_ENTRY_TYPE_SELF_HUNK = 4;
function checkAborted(signal) {
	if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
}
function writeUint32BE(b, off, val) {
	b[off] = val >>> 24 & 255;
	b[off + 1] = val >>> 16 & 255;
	b[off + 2] = val >>> 8 & 255;
	b[off + 3] = val & 255;
}
function writeUint64BE(b, off, val) {
	let v = typeof val === "bigint" ? val : BigInt(Math.floor(val));
	for (let i = 7; i >= 0; i--) {
		b[off + i] = Number(v & 255n);
		v >>= 8n;
	}
}
function sectorSizeForCueMode(mode) {
	const upper = mode.toUpperCase();
	if (upper.includes("/2352") || upper === "AUDIO") return 2352;
	if (upper.includes("/2336")) return 2336;
	if (upper.includes("/2448")) return 2448;
	return 2048;
}
async function resolveCueTracks(cueFile, companions) {
	const text = await cueFile.text();
	const tracks = [];
	let currentFileRef = "";
	let currentFileObj;
	for (const rawLine of text.split(/\r?\n/)) {
		const line = rawLine.trim();
		const fileMatch = line.match(/^FILE\s+(?:"([^"]+)"|(\S+))\s+/i);
		if (fileMatch) {
			currentFileRef = (fileMatch[1] || fileMatch[2] || "").split(/[\\/]/).pop() || "";
			const lowerRef = currentFileRef.toLowerCase();
			currentFileObj = companions.find((c) => c.name.toLowerCase() === lowerRef);
			continue;
		}
		const trackMatch = line.match(/^TRACK\s+\d+\s+(\S+)/i);
		if (trackMatch && currentFileRef) {
			if (!currentFileObj) throw new Error(`Missing track file referenced by .cue: ${currentFileRef}`);
			const mode = trackMatch[1].toUpperCase();
			tracks.push({
				file: currentFileObj,
				mode,
				sectorSize: sectorSizeForCueMode(mode)
			});
		}
	}
	if (tracks.length === 0) throw new Error("No tracks found inside .cue file.");
	return tracks;
}
var ChdWorkerPool = class {
	workers = [];
	nextId = 1;
	inflight = /* @__PURE__ */ new Map();
	rr = 0;
	constructor(count) {
		if (typeof Worker === "undefined") return;
		const n = Math.max(1, Math.min(8, count));
		for (let i = 0; i < n; i++) {
			const w = new Worker(new URL(
				/* @vite-ignore */
				"/assets/chdWorker-Bdq_3N-U.js",
				"" + import.meta.url
			), { type: "module" });
			w.onmessage = (ev) => {
				const data = ev.data;
				const entry = this.inflight.get(data.id);
				if (!entry) return;
				this.inflight.delete(data.id);
				if (data.ok) entry.resolve(data);
				else entry.reject(new Error(data.error || "CHD worker error"));
			};
			w.onerror = (ev) => {
				for (const [, entry] of this.inflight) entry.reject(new Error(ev.message || "CHD worker failed"));
				this.inflight.clear();
			};
			this.workers.push(w);
		}
	}
	get hasWorkers() {
		return this.workers.length > 0;
	}
	get size() {
		return Math.max(1, this.workers.length);
	}
	compressBatch(hunkBytes, rawHunks) {
		if (this.workers.length === 0) {
			const payloads = [];
			const crcs = [];
			const compressedFlags = [];
			for (const raw of rawHunks) {
				crcs.push(crc32Bytes(raw));
				const comp = deflateSync(raw, { level: 6 });
				if (comp.length < raw.length) {
					payloads.push(comp);
					compressedFlags.push(true);
				} else {
					payloads.push(raw);
					compressedFlags.push(false);
				}
			}
			return Promise.resolve({
				payloads,
				crcs,
				compressedFlags
			});
		}
		const id = this.nextId++;
		const worker = this.workers[this.rr++ % this.workers.length];
		const hunks = [];
		for (const r of rawHunks) hunks.push(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength));
		return new Promise((resolve, reject) => {
			this.inflight.set(id, {
				resolve: (res) => {
					const msg = res;
					resolve({
						payloads: msg.payloads.map((b) => new Uint8Array(b)),
						crcs: msg.crcs,
						compressedFlags: msg.compressedFlags
					});
				},
				reject
			});
			worker.postMessage({
				id,
				op: "compressBatch",
				hunkBytes,
				hunks
			}, hunks);
		});
	}
	decompressBatch(chunks) {
		if (this.workers.length === 0) return Promise.resolve(chunks.map((c) => inflateSync(c.compressed, { out: new Uint8Array(c.expectedLen) })));
		const id = this.nextId++;
		const worker = this.workers[this.rr++ % this.workers.length];
		const transfers = [];
		const payload = chunks.map((c) => {
			const buffer = c.compressed.buffer.slice(c.compressed.byteOffset, c.compressed.byteOffset + c.compressed.byteLength);
			transfers.push(buffer);
			return {
				buffer,
				expectedLen: c.expectedLen
			};
		});
		return new Promise((resolve, reject) => {
			this.inflight.set(id, {
				resolve: (res) => {
					resolve(res.outputs.map((b) => new Uint8Array(b)));
				},
				reject
			});
			worker.postMessage({
				id,
				op: "decompressBatch",
				chunks: payload
			}, transfers);
		});
	}
	dispose() {
		for (const w of this.workers) w.terminate();
		this.workers = [];
		this.inflight.clear();
	}
};
async function createChd(inputFile, opts) {
	checkAborted(opts.signal);
	const isCue = inputFile.name.toLowerCase().endsWith(".cue");
	const isDvd = !isCue && opts.isDvd;
	const hunkBytes = isDvd ? 16384 : 19584;
	let sourceSegments;
	if (isCue) {
		const tracks = await resolveCueTracks(inputFile, opts.companionFiles ?? []);
		sourceSegments = Array.from(new Set(tracks.map((t) => t.file))).map((f) => {
			const tr = tracks.find((t) => t.file === f);
			return {
				file: f,
				rawSectorSize: tr.sectorSize,
				mode: tr.mode
			};
		});
	} else {
		const rawSectorSize = !isDvd && inputFile.size % 2352 === 0 && inputFile.size % 2448 !== 0 ? 2352 : isDvd ? 2048 : 2448;
		sourceSegments = [{
			file: inputFile,
			rawSectorSize,
			mode: rawSectorSize === 2352 ? "MODE1_RAW" : "MODE1"
		}];
	}
	let totalRawSize = 0;
	let logicalBytes = 0;
	const segmentPlans = sourceSegments.map((seg) => {
		const pad2352 = !isDvd && seg.rawSectorSize === 2352 && seg.file.size % 2352 === 0;
		const outBytes = pad2352 ? seg.file.size / 2352 * 2448 : seg.file.size;
		totalRawSize += seg.file.size;
		logicalBytes += outBytes;
		return {
			...seg,
			pad2352,
			logicalBytes: outBytes
		};
	});
	if (logicalBytes <= 0) throw new Error("Empty input file.");
	const totalHunks = Math.ceil(logicalBytes / hunkBytes);
	const mapSize = totalHunks * 16;
	let metaPayload = null;
	if (!isDvd) {
		const trackStrings = [];
		let trackNum = 1;
		for (const seg of segmentPlans) {
			const frameSize = seg.pad2352 ? 2448 : seg.rawSectorSize === 2048 ? 2048 : 2448;
			const frames = Math.max(1, Math.floor(seg.logicalBytes / frameSize));
			const chdType = seg.mode === "AUDIO" ? "AUDIO" : seg.pad2352 ? seg.mode.includes("MODE2") ? "MODE2_RAW" : "MODE1_RAW" : "MODE1";
			trackStrings.push(`TRACK:${trackNum++} TYPE:${chdType} SUBTYPE:NONE FRAMES:${frames} PREGAP:0 PGTYPE:MODE1 PGSUB:NONE POSTGAP:0`);
		}
		const ascii = `${trackStrings.join("\0")}\0`;
		metaPayload = new TextEncoder().encode(ascii);
	}
	const hdr = new Uint8Array(CHD_V4_HEADER_SIZE);
	const mapBytes = new Uint8Array(mapSize);
	const blobParts = [hdr, mapBytes];
	const rawSha1 = new Sha1Digest();
	const combinedSha1 = new Sha1Digest();
	let shaRemaining = logicalBytes;
	let curOutOffset = CHD_V4_HEADER_SIZE + mapSize;
	const cores = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
	const pool = new ChdWorkerPool(opts.threads && opts.threads > 0 ? opts.threads : Math.min(8, cores));
	const batchHunks = 48;
	const maxInFlight = pool.size * 2;
	let segIdx = 0;
	let segFileOffset = 0;
	const SLICE_READ_BYTES = 2097152;
	let readBuf = /* @__PURE__ */ new Uint8Array(0);
	let readBufPos = 0;
	async function readNextBytes(count) {
		const out = new Uint8Array(count);
		let filled = 0;
		while (filled < count && segIdx < segmentPlans.length) {
			const seg = segmentPlans[segIdx];
			if (readBufPos >= readBuf.length) {
				if (segFileOffset >= seg.file.size) {
					segIdx++;
					segFileOffset = 0;
					continue;
				}
				const take = Math.min(SLICE_READ_BYTES, seg.file.size - segFileOffset);
				readBuf = new Uint8Array(await seg.file.slice(segFileOffset, segFileOffset + take).arrayBuffer());
				segFileOffset += take;
				readBufPos = 0;
			}
			const avail = readBuf.length - readBufPos;
			const copyLen = Math.min(avail, count - filled);
			out.set(readBuf.subarray(readBufPos, readBufPos + copyLen), filled);
			readBufPos += copyLen;
			filled += copyLen;
		}
		return filled === count ? out : out.subarray(0, filled);
	}
	async function readOneHunk() {
		const hunk = new Uint8Array(hunkBytes);
		if (segIdx >= segmentPlans.length) return hunk;
		if (!segmentPlans[segIdx].pad2352 && segmentPlans.length === 1) {
			const chunk = await readNextBytes(hunkBytes);
			hunk.set(chunk, 0);
			return hunk;
		}
		let dst = 0;
		while (dst < hunkBytes && segIdx < segmentPlans.length) if (segmentPlans[segIdx].pad2352) {
			const sec = await readNextBytes(2352);
			if (sec.length === 0) break;
			hunk.set(sec, dst);
			dst += Math.min(2448, hunkBytes - dst);
		} else {
			const chunk = await readNextBytes(hunkBytes - dst);
			if (chunk.length === 0) break;
			hunk.set(chunk, dst);
			dst += chunk.length;
		}
		return hunk;
	}
	let nextSubmitHunk = 0;
	let nextWriteHunk = 0;
	const inflightQueue = [];
	try {
		while (nextWriteHunk < totalHunks) {
			checkAborted(opts.signal);
			while (nextSubmitHunk < totalHunks && inflightQueue.length < maxInFlight) {
				const count = Math.min(batchHunks, totalHunks - nextSubmitHunk);
				const batch = [];
				for (let i = 0; i < count; i++) {
					const h = await readOneHunk();
					const hashLen = Math.min(h.length, shaRemaining);
					if (hashLen > 0) {
						const slice = hashLen === h.length ? h : h.subarray(0, hashLen);
						rawSha1.update(slice);
						combinedSha1.update(slice);
						shaRemaining -= hashLen;
					}
					batch.push(h);
				}
				nextSubmitHunk += count;
				inflightQueue.push(pool.compressBatch(hunkBytes, batch));
			}
			const res = await inflightQueue.shift();
			for (let i = 0; i < res.payloads.length; i++) {
				const payload = res.payloads[i];
				const mOff = nextWriteHunk * 16;
				writeUint64BE(mapBytes, mOff, curOutOffset);
				writeUint32BE(mapBytes, mOff + 8, res.crcs[i]);
				const len = payload.length;
				mapBytes[mOff + 12] = len >>> 8 & 255;
				mapBytes[mOff + 13] = len & 255;
				mapBytes[mOff + 14] = len >>> 16 & 255;
				mapBytes[mOff + 15] = res.compressedFlags[i] ? MAP_ENTRY_TYPE_COMPRESSED : MAP_ENTRY_TYPE_UNCOMPRESSED;
				blobParts.push(payload.buffer);
				curOutOffset += len;
				nextWriteHunk++;
			}
			opts.onProgress?.({
				fraction: Math.min(.99, nextWriteHunk / totalHunks),
				message: `CHD: ${nextWriteHunk} / ${totalHunks} blocos`
			});
		}
	} finally {
		pool.dispose();
	}
	const rawDigest = rawSha1.digest();
	let metaOffset = 0;
	if (metaPayload) {
		metaOffset = curOutOffset;
		const metaHdr = /* @__PURE__ */ new Uint8Array(16);
		const tag = new TextEncoder().encode("CHT2");
		metaHdr.set(tag, 0);
		metaHdr[4] = 1;
		metaHdr[5] = metaPayload.length >>> 16 & 255;
		metaHdr[6] = metaPayload.length >>> 8 & 255;
		metaHdr[7] = metaPayload.length & 255;
		blobParts.push(metaHdr, metaPayload);
		combinedSha1.update(tag);
		const metaLenBytes = /* @__PURE__ */ new Uint8Array(4);
		writeUint32BE(metaLenBytes, 0, metaPayload.length);
		combinedSha1.update(metaLenBytes);
		combinedSha1.update(metaPayload);
	}
	const combinedDigest = combinedSha1.digest();
	hdr.set(new TextEncoder().encode("MComprHD"), 0);
	writeUint32BE(hdr, 8, CHD_V4_HEADER_SIZE);
	writeUint32BE(hdr, 12, 4);
	writeUint32BE(hdr, 16, 0);
	writeUint32BE(hdr, 20, CHDCOMPRESSION_ZLIB);
	writeUint32BE(hdr, 24, totalHunks);
	writeUint64BE(hdr, 28, logicalBytes);
	writeUint64BE(hdr, 36, metaOffset);
	writeUint32BE(hdr, 44, hunkBytes);
	hdr.set(combinedDigest, 48);
	hdr.set(rawDigest, 88);
	opts.onProgress?.({
		fraction: 1,
		message: "Concluído!"
	});
	const outputBlob = new Blob(blobParts, { type: "application/octet-stream" });
	return {
		outputBlob,
		outputName: `${getStem(inputFile.name)}.chd`,
		inputBytes: totalRawSize,
		outputBytes: outputBlob.size
	};
}
async function extractChd(chdFile, opts = {}) {
	checkAborted(opts.signal);
	const hdr = new Uint8Array(await chdFile.slice(0, 124).arrayBuffer());
	if (hdr.length < 76 || String.fromCharCode(...hdr.subarray(0, 8)) !== "MComprHD") throw new Error("Not a valid CHD file.");
	const dv = new DataView(hdr.buffer);
	const hdrLen = dv.getUint32(8, false);
	const version = dv.getUint32(12, false);
	if (version !== 3 && version !== 4) throw new Error(`CHD v${version} extraction uses native chdman/LZMA; CHD v3/v4 ZLIB extraction is supported in browser mode.`);
	const compression = dv.getUint32(20, false);
	if (compression !== 0 && compression !== CHDCOMPRESSION_ZLIB) throw new Error(`Unsupported CHD v${version} compression codec #${compression}.`);
	const totalHunks = dv.getUint32(24, false);
	const logicalBytes = Number(dv.getBigUint64(28, false));
	const hunkBytes = dv.getUint32(44, false);
	const map = new Uint8Array(await chdFile.slice(hdrLen, hdrLen + totalHunks * 16).arrayBuffer());
	const mapDv = new DataView(map.buffer);
	const cores = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
	const pool = new ChdWorkerPool(opts.threads && opts.threads > 0 ? opts.threads : Math.min(8, cores));
	const outputHunks = [];
	let remainingOut = logicalBytes;
	try {
		const BATCH = 32;
		for (let start = 0; start < totalHunks; start += BATCH) {
			checkAborted(opts.signal);
			const end = Math.min(totalHunks, start + BATCH);
			const toDecompress = [];
			const resolvedBatch = new Array(end - start).fill(null);
			for (let h = start; h < end; h++) {
				const mOff = h * 16;
				const offset = Number(mapDv.getBigUint64(mOff, false));
				const compLen = map[mOff + 12] << 8 | map[mOff + 13] | map[mOff + 14] << 16;
				const flags = map[mOff + 15] & 15;
				if (flags === MAP_ENTRY_TYPE_COMPRESSED) {
					const comp = new Uint8Array(await chdFile.slice(offset, offset + compLen).arrayBuffer());
					toDecompress.push({
						idx: h - start,
						compressed: comp
					});
				} else if (flags === MAP_ENTRY_TYPE_UNCOMPRESSED) resolvedBatch[h - start] = new Uint8Array(await chdFile.slice(offset, offset + hunkBytes).arrayBuffer());
				else if (flags === MAP_ENTRY_TYPE_MINI) {
					const raw = new Uint8Array(hunkBytes);
					const valBytes = map.subarray(mOff, mOff + 8);
					for (let p = 0; p < hunkBytes; p += 8) {
						const take = Math.min(8, hunkBytes - p);
						raw.set(valBytes.subarray(0, take), p);
					}
					resolvedBatch[h - start] = raw;
				} else if (flags === MAP_ENTRY_TYPE_SELF_HUNK) {
					const targetIdx = offset;
					if (targetIdx < outputHunks.length) resolvedBatch[h - start] = outputHunks[targetIdx];
					else throw new Error(`Invalid CHD self-hunk reference #${targetIdx}`);
				} else throw new Error(`Unsupported CHD hunk map entry type: ${flags}`);
			}
			if (toDecompress.length > 0) {
				const inflated = await pool.decompressBatch(toDecompress.map((d) => ({
					compressed: d.compressed,
					expectedLen: hunkBytes
				})));
				for (let k = 0; k < toDecompress.length; k++) resolvedBatch[toDecompress[k].idx] = inflated[k];
			}
			for (let b = 0; b < resolvedBatch.length; b++) {
				const rawHunk = resolvedBatch[b];
				const toWrite = Math.min(rawHunk.length, remainingOut);
				outputHunks.push(toWrite === rawHunk.length ? rawHunk : rawHunk.subarray(0, toWrite));
				remainingOut -= toWrite;
			}
			opts.onProgress?.({
				fraction: end / totalHunks,
				message: `Extraindo: ${end} / ${totalHunks} blocos`
			});
		}
	} finally {
		pool.dispose();
	}
	const ext = hunkBytes % 2048 === 0 && hunkBytes % 2448 !== 0 ? "iso" : "bin";
	const outputBlob = new Blob(outputHunks, { type: "application/octet-stream" });
	const outputName = `${getStem(chdFile.name)}.${ext}`;
	opts.onProgress?.({
		fraction: 1,
		message: "Concluído!"
	});
	return {
		outputBlob,
		outputName,
		inputBytes: chdFile.size,
		outputBytes: outputBlob.size
	};
}
// src/engines/xdvdfs.ts
var SECTOR_SIZE = 2048;
var XBOX_MAGIC = "MICROSOFT*XBOX*MEDIA";
var CANDIDATE_OFFSETS = [
	0,
	405798912,
	0xfd90000,
	34078720
];
function readU16LE(b, off) {
	return (b[off] | b[off + 1] << 8) >>> 0;
}
function readU32LE$1(b, off) {
	return (b[off] | b[off + 1] << 8 | b[off + 2] << 16 | b[off + 3] << 24) >>> 0;
}
function writeU16LE$1(b, off, val) {
	b[off] = val & 255;
	b[off + 1] = val >>> 8 & 255;
}
function writeU32LE$1(b, off, val) {
	b[off] = val & 255;
	b[off + 1] = val >>> 8 & 255;
	b[off + 2] = val >>> 16 & 255;
	b[off + 3] = val >>> 24 & 255;
}
function decodeWin1252(bytes) {
	try {
		return new TextDecoder("windows-1252").decode(bytes);
	} catch {
		return String.fromCharCode(...bytes);
	}
}
function encodeWin1252(str) {
	const out = new Uint8Array(str.length);
	for (let i = 0; i < str.length; i++) {
		const code = str.charCodeAt(i);
		out[i] = code <= 255 ? code : 63;
	}
	return out;
}
function matchesMagic(buf, offset) {
	if (offset + 20 > buf.length) return false;
	for (let i = 0; i < 20; i++) if (buf[offset + i] !== XBOX_MAGIC.charCodeAt(i)) return false;
	return true;
}
async function probeXdvdfsVolume(file) {
	for (const base of CANDIDATE_OFFSETS) {
		const hdrOffset = base + 32 * SECTOR_SIZE;
		if (hdrOffset + SECTOR_SIZE > file.size) continue;
		const sec = new Uint8Array(await file.slice(hdrOffset, hdrOffset + SECTOR_SIZE).arrayBuffer());
		if (matchesMagic(sec, 0) && matchesMagic(sec, 2028)) return base;
	}
	return null;
}
async function listXdvdfs(file) {
	const volumeOffset = await probeXdvdfsVolume(file);
	if (volumeOffset === null) throw new Error("This is not an Original Xbox disc image.");
	const volOff = volumeOffset;
	const hdrOffset = volOff + 32 * SECTOR_SIZE;
	const volSec = new Uint8Array(await file.slice(hdrOffset, hdrOffset + SECTOR_SIZE).arrayBuffer());
	const rootSector = readU32LE$1(volSec, 20);
	const rootSize = readU32LE$1(volSec, 24);
	const entries = [];
	let fileCount = 0;
	let dirCount = 0;
	let filesBytes = 0;
	async function walkDir(dirSector, dirSize, prefix) {
		if (dirSector === 0 || dirSize === 0) return;
		const byteStart = volOff + dirSector * SECTOR_SIZE;
		if (byteStart + dirSize > file.size) return;
		const table = new Uint8Array(await file.slice(byteStart, byteStart + dirSize).arrayBuffer());
		const visited = /* @__PURE__ */ new Set();
		const stack = [0];
		while (stack.length > 0) {
			const byteOff = stack.pop();
			if (visited.has(byteOff) || byteOff + 14 > table.length) continue;
			visited.add(byteOff);
			const left = readU16LE(table, byteOff);
			const right = readU16LE(table, byteOff + 2);
			const startSector = readU32LE$1(table, byteOff + 4);
			const size = readU32LE$1(table, byteOff + 8);
			const attr = table[byteOff + 12];
			const nameLen = table[byteOff + 13];
			if (byteOff + 14 + nameLen > table.length) continue;
			const name = decodeWin1252(table.subarray(byteOff + 14, byteOff + 14 + nameLen));
			const fullPath = prefix ? `${prefix}/${name}` : name;
			const isDir = (attr & 16) !== 0;
			entries.push({
				path: fullPath,
				name,
				isDirectory: isDir,
				size,
				startSector
			});
			if (isDir) {
				dirCount++;
				await walkDir(startSector, size, fullPath);
			} else {
				fileCount++;
				filesBytes += size;
			}
			if (left !== 65535 && left !== 0) stack.push(left * 4);
			if (right !== 65535 && right !== 0) stack.push(right * 4);
		}
	}
	await walkDir(rootSector, rootSize, "");
	entries.sort((a, b) => a.path.localeCompare(b.path));
	const alignedFilesBytes = entries.filter((e) => !e.isDirectory).reduce((sum, e) => sum + Math.ceil(e.size / SECTOR_SIZE) * SECTOR_SIZE, 0);
	const estDirBytes = Math.max(SECTOR_SIZE, (dirCount + 1) * SECTOR_SIZE);
	const trimmedBytes = 33 * SECTOR_SIZE + estDirBytes + alignedFilesBytes;
	const reclaimableBytes = Math.max(0, file.size - trimmedBytes);
	return {
		info: {
			volumeOffset,
			hasVideoPartition: volumeOffset > 0,
			imageBytes: file.size,
			fileCount,
			dirCount,
			filesBytes,
			trimmedBytes,
			reclaimableBytes
		},
		entries
	};
}
function buildDirectoryTable(nodes) {
	if (nodes.length === 0) return {
		table: /* @__PURE__ */ new Uint8Array(0),
		totalSize: 0
	};
	const sorted = [...nodes].sort((a, b) => {
		const ua = a.name.toUpperCase();
		const ub = b.name.toUpperCase();
		return ua < ub ? -1 : ua > ub ? 1 : 0;
	});
	const bstNodes = [];
	function buildBst(lo, hi) {
		if (lo > hi) return -1;
		const mid = lo + hi >> 1;
		const idx = bstNodes.length;
		const node = sorted[mid];
		bstNodes.push({
			node,
			nameBytes: encodeWin1252(node.name),
			byteOffset: 0,
			leftIdx: -1,
			rightIdx: -1
		});
		bstNodes[idx].leftIdx = buildBst(lo, mid - 1);
		bstNodes[idx].rightIdx = buildBst(mid + 1, hi);
		return idx;
	}
	buildBst(0, sorted.length - 1);
	let cursor = 0;
	for (const b of bstNodes) {
		const alignedLen = 14 + b.nameBytes.length + 3 & -4;
		const sectorRem = SECTOR_SIZE - cursor % SECTOR_SIZE;
		if (alignedLen > sectorRem && cursor % SECTOR_SIZE !== 0) cursor += sectorRem;
		b.byteOffset = cursor;
		cursor += alignedLen;
	}
	const tableSize = Math.ceil(cursor / SECTOR_SIZE) * SECTOR_SIZE;
	const table = new Uint8Array(tableSize);
	table.fill(255);
	for (const b of bstNodes) {
		const off = b.byteOffset;
		const leftVal = b.leftIdx === -1 ? 65535 : bstNodes[b.leftIdx].byteOffset / 4;
		const rightVal = b.rightIdx === -1 ? 65535 : bstNodes[b.rightIdx].byteOffset / 4;
		writeU16LE$1(table, off, leftVal);
		writeU16LE$1(table, off + 2, rightVal);
		writeU32LE$1(table, off + 4, b.node.startSector ?? 0);
		writeU32LE$1(table, off + 8, b.node.size);
		table[off + 12] = b.node.isDirectory ? 16 : 32;
		table[off + 13] = b.nameBytes.length;
		table.set(b.nameBytes, off + 14);
	}
	return {
		table,
		totalSize: cursor
	};
}
async function buildXisoBlobFromTree(rootChildren, onProgress, signal) {
	const allDirs = [];
	const rootNode = {
		name: "",
		isDirectory: true,
		size: 0,
		children: rootChildren
	};
	const queue = [{
		node: rootNode,
		children: rootChildren
	}];
	while (queue.length > 0) {
		const cur = queue.shift();
		allDirs.push(cur);
		for (const child of cur.children) if (child.isDirectory) queue.push({
			node: child,
			children: child.children ?? []
		});
	}
	let nextSector = 33;
	for (const dir of allDirs) {
		const { table, totalSize } = buildDirectoryTable(dir.children);
		const sectors = Math.ceil(table.length / SECTOR_SIZE);
		dir.node.startSector = sectors > 0 ? nextSector : 0;
		dir.node.size = totalSize;
		nextSector += sectors;
	}
	const allFiles = [];
	for (const dir of allDirs) for (const child of dir.children) if (!child.isDirectory) {
		child.startSector = child.size > 0 ? nextSector : 0;
		nextSector += Math.ceil(child.size / SECTOR_SIZE);
		allFiles.push(child);
	}
	const headerBuf = new Uint8Array(33 * SECTOR_SIZE);
	const volOff = 32 * SECTOR_SIZE;
	for (let i = 0; i < 20; i++) {
		headerBuf[volOff + i] = XBOX_MAGIC.charCodeAt(i);
		headerBuf[67564 + i] = XBOX_MAGIC.charCodeAt(i);
	}
	writeU32LE$1(headerBuf, 65556, rootNode.startSector ?? 0);
	writeU32LE$1(headerBuf, 65560, rootNode.size);
	const parts = [headerBuf.buffer];
	for (const dir of allDirs) {
		const { table } = buildDirectoryTable(dir.children);
		if (table.length > 0) parts.push(table.buffer);
	}
	const totalFiles = allFiles.length;
	for (let i = 0; i < totalFiles; i++) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const f = allFiles[i];
		if (f.size > 0 && f.getData) {
			const blob = await f.getData();
			parts.push(blob);
			const rem = f.size % SECTOR_SIZE;
			if (rem !== 0) parts.push(new Uint8Array(SECTOR_SIZE - rem).buffer);
		}
		onProgress?.((i + 1) / Math.max(1, totalFiles));
		if (i % 25 === 0) await new Promise((r) => setTimeout(r, 0));
	}
	return new Blob(parts, { type: "application/octet-stream" });
}
async function extractXdvdfsToZip(file, onProgress, signal) {
	const listing = await listXdvdfs(file);
	const volumeOffset = listing.info.volumeOffset;
	const fileEntries = listing.entries.filter((e) => !e.isDirectory);
	const filesObj = {};
	for (let i = 0; i < fileEntries.length; i++) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const entry = fileEntries[i];
		const start = volumeOffset + entry.startSector * SECTOR_SIZE;
		const bytes = entry.size > 0 ? new Uint8Array(await file.slice(start, start + entry.size).arrayBuffer()) : /* @__PURE__ */ new Uint8Array(0);
		filesObj[entry.path] = bytes;
		onProgress?.((i + 1) / Math.max(1, fileEntries.length));
		if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0));
	}
	const zipped = zipSync(filesObj, { level: 0 });
	return {
		zipBlob: new Blob([zipped.buffer], { type: "application/zip" }),
		fileCount: fileEntries.length
	};
}
async function packFolderToXiso(files, onProgress, signal) {
	const rootChildren = [];
	const dirCache = /* @__PURE__ */ new Map();
	dirCache.set("", rootChildren);
	const ensureDir = (dirPath) => {
		if (dirCache.has(dirPath)) return dirCache.get(dirPath);
		const slash = dirPath.lastIndexOf("/");
		const parentPath = slash === -1 ? "" : dirPath.slice(0, slash);
		const name = slash === -1 ? dirPath : dirPath.slice(slash + 1);
		const parentChildren = ensureDir(parentPath);
		const children = [];
		parentChildren.push({
			name,
			isDirectory: true,
			size: 0,
			children
		});
		dirCache.set(dirPath, children);
		return children;
	};
	for (const f of files) {
		const parts = (f.webkitRelativePath || f.name).replace(/\\/g, "/").split("/").filter(Boolean);
		const trimmed = parts.length > 1 ? parts.slice(1) : parts;
		if (trimmed.length === 0) continue;
		const fileName = trimmed[trimmed.length - 1];
		const dirPath = trimmed.slice(0, -1).join("/");
		(dirPath ? ensureDir(dirPath) : rootChildren).push({
			name: fileName,
			isDirectory: false,
			size: f.size,
			getData: async () => f
		});
	}
	return buildXisoBlobFromTree(rootChildren, onProgress, signal);
}
// src/engines/chdInspect.ts
var DVD_THRESHOLD_BYTES = 838860800;
async function inspectChdFile(file) {
	const lower = file.name.toLowerCase();
	if (lower.endsWith(".iso")) {
		const xbox = await probeXdvdfsVolume(file) !== null;
		return {
			bytes: file.size,
			isDvd: xbox || file.size > DVD_THRESHOLD_BYTES,
			isXbox: xbox
		};
	}
	if (lower.endsWith(".cue") || lower.endsWith(".gdi")) {
		const text = await file.text();
		let trackCount = 0;
		if (lower.endsWith(".cue")) {
			const matches = text.match(/^\s*FILE\s+/gim);
			trackCount = matches ? matches.length : 0;
		} else trackCount = text.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
		return {
			bytes: file.size,
			isDvd: false,
			isXbox: false,
			trackCount
		};
	}
	if (lower.endsWith(".chd")) {
		if (file.size < 108) return {
			bytes: file.size,
			isDvd: false,
			isXbox: false
		};
		const hdr = new Uint8Array(await file.slice(0, 124).arrayBuffer());
		if (String.fromCharCode(...hdr.subarray(0, 8)) !== "MComprHD") return {
			bytes: file.size,
			isDvd: false,
			isXbox: false
		};
		const dv = new DataView(hdr.buffer);
		const version = dv.getUint32(12, false);
		if (version === 5 && hdr.length >= 124) {
			const codecs = [];
			for (let i = 0; i < 4; i++) {
				const tag = String.fromCharCode(hdr[16 + i * 4], hdr[16 + i * 4 + 1], hdr[16 + i * 4 + 2], hdr[16 + i * 4 + 3]).replace(/\0/g, "");
				if (tag && tag !== "\0\0\0\0") codecs.push(tag);
			}
			const logicalBytes = Number(dv.getBigUint64(32, false));
			const hunkBytes = dv.getUint32(56, false);
			const isDvd = dv.getUint32(60, false) === 2048 || logicalBytes > DVD_THRESHOLD_BYTES;
			return {
				bytes: file.size,
				isDvd,
				isXbox: false,
				chdVersion: 5,
				logicalBytes,
				hunkBytes,
				codecs
			};
		}
		if ((version === 3 || version === 4) && hdr.length >= 108) {
			const compression = dv.getUint32(20, false);
			const logicalBytes = Number(dv.getBigUint64(28, false));
			const hunkBytes = dv.getUint32(44, false);
			const isDvd = hunkBytes % 2048 === 0 && hunkBytes % 2448 !== 0 || logicalBytes > DVD_THRESHOLD_BYTES;
			return {
				bytes: file.size,
				isDvd,
				isXbox: false,
				chdVersion: version,
				logicalBytes,
				hunkBytes,
				codecs: compression === 1 ? ["zlib"] : compression === 0 ? ["none"] : [`codec#${compression}`]
			};
		}
		return {
			bytes: file.size,
			isDvd: file.size > DVD_THRESHOLD_BYTES,
			isXbox: false,
			chdVersion: version
		};
	}
	return {
		bytes: file.size,
		isDvd: false,
		isXbox: false
	};
}
// src/tabs/ChdTab.tsx
var ChdTab = () => {
	const { settings, locale, t, showError, showInfo, showSaved } = useApp();
	const [nativeAndroid] = (0, import_react.useState)(() => isNativeAndroid());
	const [action, setAction] = (0, import_react.useState)("create");
	const [discChoice, setDiscChoice] = (0, import_react.useState)("auto");
	const [queue, setQueue] = (0, import_react.useState)([]);
	const [running, setRunning] = (0, import_react.useState)(false);
	const fileInputRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	const effective = resolveEffectiveTuning(settings);
	const isValidForAction = (name) => {
		const ext = getExtension$1(name);
		if (action === "create") return ext === "cue" || ext === "gdi" || ext === "iso" || ext === "bin";
		return ext === "chd";
	};
	const addWebFiles = (files) => {
		const valid = files.filter((f) => isValidForAction(f.name));
		if (valid.length === 0) {
			if (files.length > 0) showError(t("errInvalidFileType"));
			return;
		}
		const cueFiles = valid.filter((f) => getExtension$1(f.name) === "cue");
		const binFiles = valid.filter((f) => getExtension$1(f.name) === "bin");
		const consumedBins = /* @__PURE__ */ new Set();
		const entriesToAdd = [];
		for (const cue of cueFiles) {
			consumedBins.clear();
			entriesToAdd.push({
				file: cue,
				companionBins: binFiles
			});
		}
		const skipBins = cueFiles.length > 0;
		for (const f of valid) {
			const ext = getExtension$1(f.name);
			if (ext === "cue") continue;
			if (ext === "bin" && skipBins) continue;
			entriesToAdd.push({ file: f });
		}
		const newItems = [];
		setQueue((prev) => {
			const existing = new Set(prev.map((q) => `${q.name}:${q.size}`));
			for (const entry of entriesToAdd) {
				const key = `${entry.file.name}:${entry.file.size}`;
				if (!existing.has(key)) {
					existing.add(key);
					newItems.push({
						id: `${key}-${Math.random().toString(36).slice(2)}`,
						name: entry.file.name,
						size: entry.file.size,
						source: {
							kind: "web",
							file: entry.file,
							companionBins: entry.companionBins
						},
						status: "idle",
						fraction: 0,
						message: ""
					});
				}
			}
			return [...prev, ...newItems];
		});
		for (const item of newItems) if (item.source.kind === "web") inspectChdFile(item.source.file).then((info) => {
			setQueue((prev) => prev.map((q) => q.id === item.id ? {
				...q,
				info
			} : q));
		});
	};
	const handleNativeBrowse = async () => {
		const picked = await pickNativeFiles(true);
		if (picked.length === 0) return;
		const valid = picked.filter((f) => isValidForAction(f.name));
		if (valid.length === 0) {
			showError(t("errInvalidFileType"));
			return;
		}
		const newItems = [];
		setQueue((prev) => {
			const existing = new Set(prev.map((q) => `${q.name}:${q.size}`));
			for (const f of valid) {
				const key = `${f.name}:${f.size}`;
				if (!existing.has(key)) {
					existing.add(key);
					const insp = inspectNativeFile(f.uri);
					newItems.push({
						id: `${key}-${Math.random().toString(36).slice(2)}`,
						name: f.name,
						size: f.size,
						source: {
							kind: "native",
							uri: f.uri
						},
						info: {
							bytes: insp.bytes ?? f.size,
							isDvd: insp.isDvd ?? f.size > 838860800,
							isXbox: insp.isXbox ?? false,
							chdVersion: insp.chdVersion,
							logicalBytes: insp.logicalBytes,
							hunkBytes: insp.hunkBytes,
							codecs: insp.codecs
						},
						status: "idle",
						fraction: 0,
						message: ""
					});
				}
			}
			return [...prev, ...newItems];
		});
	};
	const effectiveDvd = (item) => {
		const ext = getExtension$1(item.name);
		if (ext === "bin" || ext === "cue") return false;
		if (discChoice === "cd") return false;
		if (discChoice === "dvd") return true;
		return item.info?.isDvd ?? item.size > 838860800;
	};
	const subtitleFor = (item) => {
		const info = item.info;
		if (!info) return formatBytes(item.size, locale);
		const parts = [];
		if (action === "create") {
			if (info.isXbox) parts.push(t("chdDiscTypeXbox"));
			else parts.push(effectiveDvd(item) ? t("chdDiscTypeDvd") : t("chdDiscTypeCd"));
			if (info.trackCount && info.trackCount > 0) parts.push(`${info.trackCount} track(s)`);
		} else {
			if (info.chdVersion) parts.push(`CHD v${info.chdVersion}`);
			parts.push(info.isDvd ? t("chdDiscTypeDvd") : t("chdDiscTypeCd"));
			if (info.codecs && info.codecs.length > 0) parts.push(info.codecs.join(", "));
			if (info.logicalBytes) parts.push(`Uncompressed: ${formatBytes(info.logicalBytes, locale)}`);
		}
		if (info.bytes > 0) parts.push(formatBytes(info.bytes, locale));
		return parts.join(" · ");
	};
	const runQueue = async () => {
		if (queue.length === 0) return;
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setRunning(true);
		setQueue((prev) => prev.map((q) => ({
			...q,
			status: "idle",
			fraction: 0,
			message: "",
			error: void 0,
			resultBlob: void 0,
			resultName: void 0,
			savedPath: void 0
		})));
		const runStart = performance.now();
		let ok = 0;
		let fail = 0;
		let lastBlob;
		let lastLabel = "";
		for (let i = 0; i < queue.length; i++) {
			if (ctrl.signal.aborted) break;
			const item = queue[i];
			const itemStart = performance.now();
			const isDvd = effectiveDvd(item);
			setQueue((prev) => prev.map((x, idx) => idx === i ? {
				...x,
				status: "running",
				fraction: 0,
				message: action === "create" ? t("chdStatusCreating") : t("chdStatusExtracting")
			} : x));
			try {
				let resultBlob;
				let resultName;
				let savedPath;
				if (item.source.kind === "native") {
					if (action === "create" && getExtension$1(item.name) === "cue") throw new Error(t("chdCueMissingBin"));
					const outName = action === "create" ? `${getStem(item.name)}.chd` : `${getStem(item.name)}.${isDvd ? "iso" : "bin"}`;
					const res = await runNativeChdJob({
						action,
						uri: item.source.uri,
						outputName: outName,
						isDvd,
						signal: ctrl.signal,
						onProgress: (fraction, message) => {
							setQueue((prev) => prev.map((x, idx) => idx === i ? {
								...x,
								fraction,
								message
							} : x));
						}
					});
					savedPath = res.savedPath || `Downloads/FinalROM/${res.outputName || outName}`;
					resultName = res.outputName || outName;
				} else {
					const threads = effective.chdNumProcessors;
					const res = action === "create" ? await createChd(item.source.file, {
						isDvd,
						threads,
						companionFiles: item.source.companionBins,
						signal: ctrl.signal,
						onProgress: (p) => setQueue((prev) => prev.map((x, idx) => idx === i ? {
							...x,
							fraction: p.fraction,
							message: p.message
						} : x))
					}) : await extractChd(item.source.file, {
						threads,
						signal: ctrl.signal,
						onProgress: (p) => setQueue((prev) => prev.map((x, idx) => idx === i ? {
							...x,
							fraction: p.fraction,
							message: p.message
						} : x))
					});
					resultBlob = res.outputBlob;
					resultName = res.outputName;
					savedPath = (await downloadBlobAsync(resultBlob, resultName)).savedPath;
				}
				const dur = ((performance.now() - itemStart) / 1e3).toFixed(2);
				ok++;
				lastBlob = resultBlob;
				lastLabel = savedPath || resultName || item.name;
				setQueue((prev) => prev.map((x, idx) => idx === i ? {
					...x,
					status: "success",
					fraction: 1,
					durationSec: dur,
					resultBlob,
					resultName,
					savedPath
				} : x));
			} catch (err) {
				if (err.name === "AbortError") break;
				fail++;
				const msg = err instanceof Error ? err.message : String(err);
				setQueue((prev) => prev.map((x, idx) => idx === i ? {
					...x,
					status: "failure",
					error: msg
				} : x));
				if (queue.length === 1) showError(msg);
			}
		}
		const totalSec = ((performance.now() - runStart) / 1e3).toFixed(2);
		setRunning(false);
		abortRef.current = null;
		if (!ctrl.signal.aborted) {
			if (queue.length === 1 && ok === 1) showSaved(lastLabel, lastBlob, `${totalSec}s`);
			else if (queue.length > 1) showInfo(t("batchSummary", {
				success: ok,
				failed: fail,
				time: totalSec
			}));
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DragDropZone, {
		hintText: action === "create" ? t("chdCreateHint") : t("chdExtractHint"),
		onFilesDropped: addWebFiles,
		className: "flex h-full flex-col",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-3.5 p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-segmented grid grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: running,
						onClick: () => {
							setAction("create");
							setQueue([]);
						},
						"data-active": action === "create",
						style: { color: action === "create" ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
						className: "glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
						children: t("chdCreate")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: running,
						onClick: () => {
							setAction("extract");
							setQueue([]);
						},
						"data-active": action === "extract",
						style: { color: action === "extract" ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
						className: "glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
						children: t("chdExtract")
					})]
				}),
				action === "create" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card glass-refract-rim space-y-2.5 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs font-semibold uppercase tracking-wide opacity-80",
						children: t("chdDiscType")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "glass-segmented grid grid-cols-3",
						children: [
							"auto",
							"cd",
							"dvd"
						].map((choice) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: running,
							onClick: () => setDiscChoice(choice),
							"data-active": discChoice === choice,
							style: { color: discChoice === choice ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
							className: "glass-segment-btn min-h-[36px] py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
							children: choice === "auto" ? t("chdDiscTypeAuto") : choice === "cd" ? t("chdDiscTypeCd") : t("chdDiscTypeDvd")
						}, choice))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: fileInputRef,
							type: "file",
							multiple: true,
							accept: action === "create" ? ".iso,.bin,.cue,.gdi" : ".chd",
							className: "hidden",
							onChange: (e) => {
								if (e.target.files) addWebFiles(Array.from(e.target.files));
								e.target.value = "";
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: running,
							onClick: () => nativeAndroid ? void handleNativeBrowse() : fileInputRef.current?.click(),
							className: "m3-filled-btn",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), t("btnBrowse")]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: running || queue.length === 0,
							onClick: () => setQueue([]),
							className: "m3-outlined-btn",
							children: t("btnClearQueue")
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[160px]",
					children: queue.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex h-full min-h-[150px] flex-col items-center justify-center gap-2 p-4 text-center",
						style: { color: "var(--md-on-surface-variant)" },
						children: [action === "create" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Disc, { className: "h-11 w-11 opacity-55" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-11 w-11 opacity-55" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: action === "create" ? t("chdEmptyCreate") : t("chdEmptyExtract")
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						style: { borderColor: "var(--md-outline-variant)" },
						children: queue.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 px-3 py-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 flex-1 items-center gap-3",
									children: [item.info?.isXbox ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gamepad2, { className: "h-5 w-5 shrink-0 opacity-80" }) : action === "extract" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-5 w-5 shrink-0 opacity-80" }) : effectiveDvd(item) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "h-5 w-5 shrink-0 opacity-80" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Disc, { className: "h-5 w-5 shrink-0 opacity-80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-sm font-medium",
											children: item.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs tabular-nums",
											style: { color: item.status === "failure" ? "var(--md-error)" : item.status === "success" ? "var(--md-success)" : "var(--md-on-surface-variant)" },
											children: item.status === "failure" ? item.error || t("statusError") : item.status === "running" ? item.message : item.status === "success" ? [item.durationSec ? t("doneInSeconds", { seconds: item.durationSec }) : null, item.savedPath || item.resultName].filter(Boolean).join(" · ") : subtitleFor(item)
										})]
									})]
								}),
								item.status === "running" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-24 shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "m3-progress-track",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "m3-progress-bar",
											style: { width: `${Math.round(item.fraction * 100)}%` }
										})
									})
								}),
								item.status === "success" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex shrink-0 items-center gap-1.5",
									children: [item.resultBlob && item.resultName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void downloadBlobAsync(item.resultBlob, item.resultName),
										className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer",
										title: t("btnDownload"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
											className: "h-4 w-4",
											style: { color: "var(--md-primary)" }
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "h-5 w-5",
										style: { color: "var(--md-success)" }
									})]
								}),
								item.status === "failure" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleExclamationPoint, {
									className: "h-5 w-5 shrink-0",
									style: { color: "var(--md-error)" }
								}),
								item.status === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: running,
									onClick: () => setQueue((prev) => prev.filter((_, i) => i !== idx)),
									className: "glass-press flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30",
									title: t("btnRemove"),
									"aria-label": t("btnRemove"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash, { className: "h-4 w-4" })
								})
							]
						}, item.id))
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center pb-2",
					children: running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => abortRef.current?.abort(),
						className: "m3-filled-btn",
						style: {
							background: "var(--md-error)",
							color: "var(--md-on-error)"
						},
						children: t("btnCancel")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: queue.length === 0,
						onClick: () => void runQueue(),
						className: "m3-filled-btn",
						children: action === "create" ? t("btnCreate") : t("btnExtract")
					})
				})
			]
		})
	});
};
// src/components/Dialogs.tsx
var CreditsDialog = ({ open, onClose }) => {
	const { t } = useApp();
	if (!open) return null;
	const credits = [
		{
			title: "MAME",
			subtitle: t("creditMame"),
			urls: ["https://mamedev.org"]
		},
		{
			title: "UniPatcher (btimofeev)",
			subtitle: t("creditUniPatcher"),
			urls: ["https://github.com/btimofeev/UniPatcher"]
		},
		{
			title: "NSZ (nicoboss)",
			subtitle: t("creditNsz"),
			urls: ["https://github.com/nicoboss/nsz"]
		},
		{
			title: "xdelta (jmacd)",
			subtitle: t("creditXdelta"),
			urls: ["https://github.com/jmacd/xdelta"]
		},
		{
			title: "zstd (Meta Platforms)",
			subtitle: t("creditZstd"),
			urls: ["https://github.com/facebook/zstd"]
		},
		{
			title: "xdvdfs (antangelo)",
			subtitle: t("creditXdvdfs"),
			urls: ["https://github.com/antangelo/xdvdfs"]
		},
		{
			title: "b3DS (b1k & DemonKingSwarn)",
			subtitle: t("creditB3ds"),
			urls: ["https://github.com/b1k/b3DS", "https://github.com/DemonKingSwarn/b3DS"]
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				background: "var(--glass-bg-elevated)",
				color: "var(--md-on-surface)",
				borderColor: "var(--glass-border)",
				boxShadow: "inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)"
			},
			className: "tab-panel-animate flex max-h-[85vh] w-full max-w-lg flex-col rounded-3xl border backdrop-blur-2xl",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b px-6 py-4",
					style: { borderColor: "var(--md-outline-variant)" },
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: t("creditsTitle")
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 space-y-4 overflow-y-auto px-6 py-4",
					children: credits.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-sm font-bold",
								children: c.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								style: { color: "var(--md-on-surface-variant)" },
								className: "text-xs leading-relaxed",
								children: c.subtitle
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-col gap-1 pt-0.5",
								children: c.urls.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: u,
									target: "_blank",
									rel: "noreferrer",
									style: { color: "var(--md-primary)" },
									className: "inline-flex items-center gap-1 text-xs underline hover:opacity-80",
									children: [u, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3 w-3" })]
								}, u))
							})
						]
					}, c.title))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end border-t px-6 py-3",
					style: { borderColor: "var(--md-outline-variant)" },
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						style: { color: "var(--md-primary)" },
						className: "glass-press min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10 cursor-pointer",
						children: t("btnClose")
					})
				})
			]
		})
	});
};
var XboxContentsDialog = ({ open, filename, listing, onClose }) => {
	const { t, locale } = useApp();
	if (!open || !listing) return null;
	const { info, entries } = listing;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				background: "var(--glass-bg-elevated)",
				color: "var(--md-on-surface)",
				borderColor: "var(--glass-border)",
				boxShadow: "inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)"
			},
			className: "tab-panel-animate flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border backdrop-blur-2xl",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-b px-6 py-4",
					style: { borderColor: "var(--md-outline-variant)" },
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "truncate text-lg font-semibold",
						children: filename
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						style: { color: "var(--md-on-surface-variant)" },
						className: "mt-1 text-xs tabular-nums",
						children: t("xboxContentsSummary", {
							files: info.fileCount,
							dirs: info.dirCount,
							size: formatBytes(info.filesBytes, locale)
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 divide-y overflow-y-auto px-6 py-2",
					style: { borderColor: "var(--md-outline-variant)" },
					children: entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3 py-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-2",
							children: [entry.isDirectory ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Folder, { className: "h-4 w-4 shrink-0 opacity-75" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(File, { className: "h-4 w-4 shrink-0 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate font-mono-plex",
								children: entry.path
							})]
						}), !entry.isDirectory && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: { color: "var(--md-on-surface-variant)" },
							className: "shrink-0 font-mono-plex tabular-nums",
							children: formatBytes(entry.size, locale)
						})]
					}, entry.path))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end border-t px-6 py-3",
					style: { borderColor: "var(--md-outline-variant)" },
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						style: { color: "var(--md-primary)" },
						className: "glass-press min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10 cursor-pointer",
						children: t("btnClose")
					})
				})
			]
		})
	});
};
var SwitchContentsDialog = ({ open, filename, entries, onClose }) => {
	const { t, locale } = useApp();
	if (!open || !entries) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				background: "var(--glass-bg-elevated)",
				color: "var(--md-on-surface)",
				borderColor: "var(--glass-border)",
				boxShadow: "inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)"
			},
			className: "tab-panel-animate flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border backdrop-blur-2xl",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-b px-6 py-4",
					style: { borderColor: "var(--md-outline-variant)" },
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "truncate text-lg font-semibold",
						children: filename
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						style: { color: "var(--md-on-surface-variant)" },
						className: "mt-1 text-xs tabular-nums",
						children: [entries.length, " entries"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 divide-y overflow-y-auto px-6 py-2",
					style: { borderColor: "var(--md-outline-variant)" },
					children: entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3 py-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(File, { className: "h-4 w-4 shrink-0 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate font-mono-plex",
								children: entry.name
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: { color: "var(--md-on-surface-variant)" },
							className: "shrink-0 font-mono-plex tabular-nums",
							children: formatBytes(entry.size, locale)
						})]
					}, `${entry.name}-${entry.offset}`))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end border-t px-6 py-3",
					style: { borderColor: "var(--md-outline-variant)" },
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						style: { color: "var(--md-primary)" },
						className: "glass-press min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10 cursor-pointer",
						children: t("btnClose")
					})
				})
			]
		})
	});
};
// src/tabs/XboxTab.tsx
var XboxTab = () => {
	const { locale, t, showError, showInfo, showSaved } = useApp();
	const [mode, setMode] = (0, import_react.useState)("unpack");
	const [images, setImages] = (0, import_react.useState)([]);
	const [folders, setFolders] = (0, import_react.useState)([]);
	const [running, setRunning] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)(null);
	const [contentsModal, setContentsModal] = (0, import_react.useState)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const folderInputRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	const isPack = mode === "pack";
	const addImages = (files) => {
		const valid = files.filter((f) => {
			const ext = getExtension$1(f.name);
			return ext === "iso" || ext === "xiso";
		});
		if (valid.length === 0) {
			if (files.length > 0) showError(t("errInvalidFileType"));
			return;
		}
		const added = [];
		setImages((prev) => {
			const seen = new Set(prev.map((q) => `${q.file.name}:${q.file.size}`));
			for (const f of valid) {
				const key = `${f.name}:${f.size}`;
				if (!seen.has(key)) {
					seen.add(key);
					added.push({
						id: `${key}-${Math.random().toString(36).slice(2)}`,
						file: f
					});
				}
			}
			return [...prev, ...added];
		});
		for (const item of added) listXdvdfs(item.file).then((listing) => {
			setImages((prev) => prev.map((q) => q.id === item.id ? {
				...q,
				listing
			} : q));
		}).catch(() => {
			setImages((prev) => prev.map((q) => q.id === item.id ? {
				...q,
				error: t("xboxNotXboxImage")
			} : q));
		});
	};
	const handleFolderDropped = (dropped) => {
		if (!dropped.name || dropped.files.length === 0) {
			showError(t("xboxNeedFolder"));
			return;
		}
		const totalBytes = dropped.files.reduce((s, f) => s + f.size, 0);
		setFolders((prev) => [...prev, {
			id: `${dropped.name}-${Math.random().toString(36).slice(2)}`,
			name: dropped.name,
			files: dropped.files,
			totalBytes
		}]);
	};
	const handleFolderInput = (fileList) => {
		const files = Array.from(fileList);
		if (files.length === 0) return;
		const folderName = (files[0].webkitRelativePath || files[0].name).split("/")[0] || "xbox-game";
		const totalBytes = files.reduce((s, f) => s + f.size, 0);
		setFolders((prev) => [...prev, {
			id: `${folderName}-${Math.random().toString(36).slice(2)}`,
			name: folderName,
			files,
			totalBytes
		}]);
	};
	const runAction = async () => {
		if (isPack && folders.length === 0) return;
		if (!isPack && images.length === 0) return;
		if (!isPack) {
			const invalid = images.find((i) => !i.listing);
			if (invalid) {
				showError(t("xboxInvalidSelection", { name: invalid.file.name }));
				return;
			}
		}
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setRunning(true);
		const total = isPack ? folders.length : images.length;
		const runStart = Date.now();
		let ok = 0;
		let failed = 0;
		let firstErr = null;
		let lastBlob;
		let lastOutName = "";
		for (let i = 0; i < total; i++) {
			if (ctrl.signal.aborted) break;
			const updateEta = (fraction) => {
				const overall = (i + fraction) / total;
				const elapsedMs = Date.now() - runStart;
				let eta = null;
				if (overall > .03 && elapsedMs > 3e3) {
					const remMs = elapsedMs * (1 - overall) / overall;
					eta = t("etaRemaining", { time: formatDuration(remMs) });
				}
				setProgress({
					index: i + 1,
					total,
					fraction,
					eta
				});
			};
			updateEta(0);
			try {
				if (mode === "unpack") {
					const item = images[i];
					const { zipBlob } = await extractXdvdfsToZip(item.file, updateEta, ctrl.signal);
					const outName = `${getStem(item.file.name)}.zip`;
					const saved = await downloadBlobAsync(zipBlob, outName);
					lastBlob = zipBlob;
					lastOutName = saved.savedPath || outName;
					ok++;
				} else {
					const folder = folders[i];
					const blob = await packFolderToXiso(folder.files, updateEta, ctrl.signal);
					const outName = `${folder.name}.iso`;
					const saved = await downloadBlobAsync(blob, outName);
					lastBlob = blob;
					lastOutName = saved.savedPath || outName;
					ok++;
				}
			} catch (err) {
				if (err.name === "AbortError") break;
				failed++;
				firstErr ??= err instanceof Error ? err.message : String(err);
			}
		}
		const totalMs = Math.max(1e3, Date.now() - runStart);
		setRunning(false);
		setProgress(null);
		abortRef.current = null;
		if (ctrl.signal.aborted) return;
		if (failed > 0) showError(`${t("queueFailuresSummary", {
			failed,
			total
		})}${firstErr ? `: ${firstErr}` : ""}`);
		if (ok > 0) {
			const timeStr = formatDuration(totalMs);
			if (total === 1 && lastBlob) showSaved(lastOutName, lastBlob, timeStr);
			else showInfo(`${t("queueDoneSummary", {
				ok,
				total
			})} (${timeStr})`);
		}
	};
	const subtitleForImage = (item) => {
		if (item.error) return item.error;
		if (!item.listing) return formatBytes(item.file.size, locale);
		const info = item.listing.info;
		return [
			info.hasVideoPartition ? t("xboxKindDump") : "XISO",
			formatBytes(info.imageBytes, locale),
			t("xboxFilesSummary", {
				files: info.fileCount,
				size: formatBytes(info.filesBytes, locale)
			})
		].join(" · ");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DragDropZone, {
		hintText: isPack ? t("xboxHintFolder") : t("xboxHintImages"),
		onFilesDropped: isPack ? void 0 : addImages,
		onFolderDropped: isPack ? handleFolderDropped : void 0,
		className: "flex h-full flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-3.5 p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "glass-segmented grid grid-cols-2",
					children: ["unpack", "pack"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: running,
						onClick: () => {
							setMode(m);
							setImages([]);
							setFolders([]);
						},
						"data-active": mode === m,
						style: { color: mode === m ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
						className: "glass-segment-btn min-h-[40px] py-2 text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
						children: m === "unpack" ? t("xboxModeUnpack") : t("xboxModePack")
					}, m))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs leading-relaxed",
					style: { color: "var(--md-on-surface-variant)" },
					children: mode === "unpack" ? t("xboxModeUnpackDesc") : t("xboxModePackDesc")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: fileInputRef,
							type: "file",
							multiple: true,
							accept: ".iso,.xiso",
							className: "hidden",
							onChange: (e) => {
								if (e.target.files) addImages(Array.from(e.target.files));
								e.target.value = "";
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: folderInputRef,
							type: "file",
							multiple: true,
							webkitdirectory: "",
							className: "hidden",
							onChange: (e) => {
								if (e.target.files) handleFolderInput(e.target.files);
								e.target.value = "";
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: running,
							onClick: () => isPack ? folderInputRef.current?.click() : fileInputRef.current?.click(),
							className: "m3-filled-btn",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), isPack ? t("xboxAddFolder") : t("btnBrowse")]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: running || (isPack ? folders.length === 0 : images.length === 0),
							onClick: () => isPack ? setFolders([]) : setImages([]),
							className: "m3-outlined-btn",
							children: t("btnClearQueue")
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[180px]",
					children: (isPack ? folders.length === 0 : images.length === 0) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex h-full min-h-[170px] flex-col items-center justify-center gap-2 p-4 text-center",
						style: { color: "var(--md-on-surface-variant)" },
						children: [isPack ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderOpen, { className: "h-11 w-11 opacity-55" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gamepad2, { className: "h-11 w-11 opacity-55" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: isPack ? t("xboxEmptyFolders") : t("xboxEmptyImages")
						})]
					}) : isPack ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						style: { borderColor: "var(--md-outline-variant)" },
						children: folders.map((folder, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Folder, { className: "h-5 w-5 shrink-0 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-medium",
										children: folder.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs tabular-nums",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("xboxFilesSummary", {
											files: folder.files.length,
											size: formatBytes(folder.totalBytes, locale)
										})
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: running,
								onClick: () => setFolders((prev) => prev.filter((_, i) => i !== idx)),
								className: "glass-press flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash, { className: "h-4 w-4" })
							})]
						}, folder.id))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						style: { borderColor: "var(--md-outline-variant)" },
						children: images.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gamepad2, { className: "h-5 w-5 shrink-0 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-medium",
										children: item.file.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs tabular-nums",
										style: { color: item.error ? "var(--md-error)" : "var(--md-on-surface-variant)" },
										children: subtitleForImage(item)
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 items-center gap-1",
								children: [item.listing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setContentsModal({
										filename: item.file.name,
										listing: item.listing
									}),
									className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-80 hover:bg-white/10 hover:opacity-100 cursor-pointer",
									title: t("xboxViewContents"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "h-4 w-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: running,
									onClick: () => setImages((prev) => prev.filter((_, i) => i !== idx)),
									className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30",
									title: t("btnRemove"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash, { className: "h-4 w-4" })
								})]
							})]
						}, item.id))
					})
				}),
				running && progress && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "m3-progress-track",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "m3-progress-bar",
								style: { width: `${Math.round(progress.fraction * 100)}%` }
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-center text-sm tabular-nums",
							style: { color: "var(--md-on-surface-variant)" },
							children: [
								progress.total > 1 ? `${t("queueFileProgress", {
									current: progress.index,
									total: progress.total
								})} · ` : "",
								mode === "unpack" ? t("xboxStatusUnpacking") : t("xboxStatusPacking"),
								" ",
								Math.round(progress.fraction * 100),
								"%"
							]
						}),
						progress.eta && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-center text-xs tabular-nums",
							style: { color: "var(--md-on-surface-variant)" },
							children: progress.eta
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center pb-2",
					children: running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							abortRef.current?.abort();
							showInfo(t("statusCancelling"));
						},
						className: "m3-filled-btn",
						style: {
							background: "var(--md-error)",
							color: "var(--md-on-error)"
						},
						children: t("btnCancel")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: isPack ? folders.length === 0 : images.length === 0,
						onClick: runAction,
						className: "m3-filled-btn",
						children: mode === "unpack" ? t("xboxBtnUnpack") : t("xboxBtnPack")
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(XboxContentsDialog, {
			open: contentsModal !== null,
			filename: contentsModal?.filename ?? "",
			listing: contentsModal?.listing ?? null,
			onClose: () => setContentsModal(null)
		})]
	});
};
// src/engines/switchCrypto.ts
var SBOX = new Uint8Array([
	99,
	124,
	119,
	123,
	242,
	107,
	111,
	197,
	48,
	1,
	103,
	43,
	254,
	215,
	171,
	118,
	202,
	130,
	201,
	125,
	250,
	89,
	71,
	240,
	173,
	212,
	162,
	175,
	156,
	164,
	114,
	192,
	183,
	253,
	147,
	38,
	54,
	63,
	247,
	204,
	52,
	165,
	229,
	241,
	113,
	216,
	49,
	21,
	4,
	199,
	35,
	195,
	24,
	150,
	5,
	154,
	7,
	18,
	128,
	226,
	235,
	39,
	178,
	117,
	9,
	131,
	44,
	26,
	27,
	110,
	90,
	160,
	82,
	59,
	214,
	179,
	41,
	227,
	47,
	132,
	83,
	209,
	0,
	237,
	32,
	252,
	177,
	91,
	106,
	203,
	190,
	57,
	74,
	76,
	88,
	207,
	208,
	239,
	170,
	251,
	67,
	77,
	51,
	133,
	69,
	249,
	2,
	127,
	80,
	60,
	159,
	168,
	81,
	163,
	64,
	143,
	146,
	157,
	56,
	245,
	188,
	182,
	218,
	33,
	16,
	255,
	243,
	210,
	205,
	12,
	19,
	236,
	95,
	151,
	68,
	23,
	196,
	167,
	126,
	61,
	100,
	93,
	25,
	115,
	96,
	129,
	79,
	220,
	34,
	42,
	144,
	136,
	70,
	238,
	184,
	20,
	222,
	94,
	11,
	219,
	224,
	50,
	58,
	10,
	73,
	6,
	36,
	92,
	194,
	211,
	172,
	98,
	145,
	149,
	228,
	121,
	231,
	200,
	55,
	109,
	141,
	213,
	78,
	169,
	108,
	86,
	244,
	234,
	101,
	122,
	174,
	8,
	186,
	120,
	37,
	46,
	28,
	166,
	180,
	198,
	232,
	221,
	116,
	31,
	75,
	189,
	139,
	138,
	112,
	62,
	181,
	102,
	72,
	3,
	246,
	14,
	97,
	53,
	87,
	185,
	134,
	193,
	29,
	158,
	225,
	248,
	152,
	17,
	105,
	217,
	142,
	148,
	155,
	30,
	135,
	233,
	206,
	85,
	40,
	223,
	140,
	161,
	137,
	13,
	191,
	230,
	66,
	104,
	65,
	153,
	45,
	15,
	176,
	84,
	187,
	22
]);
var INV_SBOX = /* @__PURE__ */ new Uint8Array(256);
for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;
var RCON = new Uint8Array([
	1,
	2,
	4,
	8,
	16,
	32,
	64,
	128,
	27,
	54
]);
function xtime(a) {
	return (a << 1 ^ (a & 128 ? 27 : 0)) & 255;
}
function gfMul(a, b) {
	let res = 0;
	let aa = a;
	let bb = b;
	for (let i = 0; i < 8; i++) {
		if (bb & 1) res ^= aa;
		aa = xtime(aa);
		bb >>>= 1;
	}
	return res;
}
function expandAes128Key(key) {
	const rk = /* @__PURE__ */ new Uint8Array(176);
	rk.set(key.subarray(0, 16), 0);
	let bytes = 16;
	let rconIdx = 0;
	const tmp = /* @__PURE__ */ new Uint8Array(4);
	while (bytes < 176) {
		tmp[0] = rk[bytes - 4];
		tmp[1] = rk[bytes - 3];
		tmp[2] = rk[bytes - 2];
		tmp[3] = rk[bytes - 1];
		if (bytes % 16 === 0) {
			const t = tmp[0];
			tmp[0] = SBOX[tmp[1]] ^ RCON[rconIdx++];
			tmp[1] = SBOX[tmp[2]];
			tmp[2] = SBOX[tmp[3]];
			tmp[3] = SBOX[t];
		}
		for (let i = 0; i < 4; i++) {
			rk[bytes] = rk[bytes - 16] ^ tmp[i];
			bytes++;
		}
	}
	return rk;
}
function aes128EncryptBlock(key, input) {
	const rk = expandAes128Key(key);
	const s = new Uint8Array(input.subarray(0, 16));
	for (let i = 0; i < 16; i++) s[i] ^= rk[i];
	for (let round = 1; round <= 10; round++) {
		for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]];
		let t = s[1];
		s[1] = s[5];
		s[5] = s[9];
		s[9] = s[13];
		s[13] = t;
		t = s[2];
		s[2] = s[10];
		s[10] = t;
		t = s[6];
		s[6] = s[14];
		s[14] = t;
		t = s[15];
		s[15] = s[11];
		s[11] = s[7];
		s[7] = s[3];
		s[3] = t;
		if (round < 10) for (let c = 0; c < 4; c++) {
			const i = c * 4;
			const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
			const x = a0 ^ a1 ^ a2 ^ a3;
			s[i] ^= x ^ xtime(a0 ^ a1);
			s[i + 1] ^= x ^ xtime(a1 ^ a2);
			s[i + 2] ^= x ^ xtime(a2 ^ a3);
			s[i + 3] ^= x ^ xtime(a3 ^ a0);
		}
		const rOff = round * 16;
		for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];
	}
	return s;
}
function aes128DecryptBlock(key, input) {
	const rk = expandAes128Key(key);
	const s = new Uint8Array(input.subarray(0, 16));
	for (let i = 0; i < 16; i++) s[i] ^= rk[160 + i];
	for (let round = 9; round >= 0; round--) {
		let t = s[13];
		s[13] = s[9];
		s[9] = s[5];
		s[5] = s[1];
		s[1] = t;
		t = s[2];
		s[2] = s[10];
		s[10] = t;
		t = s[6];
		s[6] = s[14];
		s[14] = t;
		t = s[3];
		s[3] = s[7];
		s[7] = s[11];
		s[11] = s[15];
		s[15] = t;
		for (let i = 0; i < 16; i++) s[i] = INV_SBOX[s[i]];
		const rOff = round * 16;
		for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];
		if (round > 0) for (let c = 0; c < 4; c++) {
			const i = c * 4;
			const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
			s[i] = gfMul(a0, 14) ^ gfMul(a1, 11) ^ gfMul(a2, 13) ^ gfMul(a3, 9);
			s[i + 1] = gfMul(a0, 9) ^ gfMul(a1, 14) ^ gfMul(a2, 11) ^ gfMul(a3, 13);
			s[i + 2] = gfMul(a0, 13) ^ gfMul(a1, 9) ^ gfMul(a2, 14) ^ gfMul(a3, 11);
			s[i + 3] = gfMul(a0, 11) ^ gfMul(a1, 13) ^ gfMul(a2, 9) ^ gfMul(a3, 14);
		}
	}
	return s;
}
function gf128MulAlphaLE(tweak) {
	const carry = tweak[15] & 128;
	for (let i = 15; i > 0; i--) tweak[i] = (tweak[i] << 1 | tweak[i - 1] >>> 7) & 255;
	tweak[0] = (tweak[0] << 1 ^ (carry ? 135 : 0)) & 255;
}
function nintendoXtsTransformSector(headerKey, sectorBytes, sectorNum, encrypt) {
	const dataKey = headerKey.subarray(0, 16);
	const tweakKey = headerKey.subarray(16, 32);
	const rawTweak = /* @__PURE__ */ new Uint8Array(16);
	let s = sectorNum;
	for (let i = 15; i >= 8 && s > 0; i--) {
		rawTweak[i] = s & 255;
		s = Math.floor(s / 256);
	}
	const T = aes128EncryptBlock(tweakKey, rawTweak);
	const out = new Uint8Array(sectorBytes.length);
	const blk = /* @__PURE__ */ new Uint8Array(16);
	for (let off = 0; off < sectorBytes.length; off += 16) {
		for (let k = 0; k < 16; k++) blk[k] = sectorBytes[off + k] ^ T[k];
		const res = encrypt ? aes128EncryptBlock(dataKey, blk) : aes128DecryptBlock(dataKey, blk);
		for (let k = 0; k < 16; k++) out[off + k] = res[k] ^ T[k];
		gf128MulAlphaLE(T);
	}
	return out;
}
function decryptNcaHeader(rawHeader, headerKey) {
	const plainMagic = String.fromCharCode(rawHeader[512], rawHeader[513], rawHeader[514], rawHeader[515]);
	if (plainMagic === "NCA3" || plainMagic === "NCA2") return new Uint8Array(rawHeader);
	const out = /* @__PURE__ */ new Uint8Array(3072);
	out.set(nintendoXtsTransformSector(headerKey, rawHeader.subarray(0, 512), 0, false), 0);
	out.set(nintendoXtsTransformSector(headerKey, rawHeader.subarray(512, 1024), 1, false), 512);
	const magic = String.fromCharCode(out[512], out[513], out[514], out[515]);
	if (magic !== "NCA3" && magic !== "NCA2") throw new Error("Failed to decrypt NCA header — check that prod.keys matches this title.");
	const isNca2 = magic === "NCA2";
	for (let sec = 2; sec < 6; sec++) {
		const off = sec * 512;
		out.set(nintendoXtsTransformSector(headerKey, rawHeader.subarray(off, off + 512), isNca2 ? 0 : sec, false), off);
	}
	return out;
}
function encryptNca3Header(plainHeader, headerKey) {
	const out = /* @__PURE__ */ new Uint8Array(3072);
	for (let sec = 0; sec < 6; sec++) {
		const off = sec * 512;
		out.set(nintendoXtsTransformSector(headerKey, plainHeader.subarray(off, off + 512), sec, true), off);
	}
	return out;
}
function hexToBytes(hex) {
	const out = new Uint8Array(hex.length / 2);
	for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	return out;
}
function parseProdKeysMap(text) {
	const map = /* @__PURE__ */ new Map();
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.trim();
		if (!line || line.startsWith("#")) continue;
		const eq = line.indexOf("=");
		if (eq === -1) continue;
		const k = line.slice(0, eq).trim().toLowerCase();
		const v = line.slice(eq + 1).trim();
		if (/^[0-9a-fA-F]+$/.test(v) && v.length % 2 === 0) map.set(k, hexToBytes(v));
	}
	return map;
}
function generateKek(src, masterKey, aesKekGenSrc, aesKeyGenSrc) {
	const srcKek = aes128DecryptBlock(aes128DecryptBlock(masterKey, aesKekGenSrc), src);
	return aesKeyGenSrc ? aes128DecryptBlock(srcKek, aesKeyGenSrc) : srcKek;
}
function deriveKeyAreaKey(keys, kaekIndex, masterKeyIndex) {
	const typeName = kaekIndex === 0 ? "application" : kaekIndex === 1 ? "ocean" : "system";
	const suffix = masterKeyIndex.toString(16).padStart(2, "0");
	const direct = keys.get(`key_area_key_${typeName}_${suffix}`);
	if (direct && direct.length >= 16) return direct.subarray(0, 16);
	const master = keys.get(`master_key_${suffix}`);
	const src = keys.get(`key_area_key_${typeName}_source`);
	const kekGen = keys.get("aes_kek_generation_source");
	const keyGen = keys.get("aes_key_generation_source");
	if (!master || !src || !kekGen || !keyGen) throw new Error(`Missing key_area_key_${typeName}_${suffix} (or master_key_${suffix}) in prod.keys.`);
	return generateKek(src, master, kekGen, keyGen);
}
function deriveTitleKek(keys, masterKeyIndex) {
	const suffix = masterKeyIndex.toString(16).padStart(2, "0");
	const direct = keys.get(`titlekek_${suffix}`);
	if (direct && direct.length >= 16) return direct.subarray(0, 16);
	const master = keys.get(`master_key_${suffix}`);
	const src = keys.get("titlekek_source");
	if (!master || !src) throw new Error(`Missing titlekek_${suffix} (or master_key_${suffix}) in prod.keys.`);
	return aes128DecryptBlock(master, src);
}
async function importAesCtrKey(rawKey16) {
	const copy = /* @__PURE__ */ new Uint8Array(16);
	copy.set(rawKey16.subarray(0, 16));
	return crypto.subtle.importKey("raw", copy.buffer, { name: "AES-CTR" }, false, ["decrypt", "encrypt"]);
}
function makeNcaCtrIv(upperNonce8, ncaAbsOffset, generationOverride) {
	const ivBuf = /* @__PURE__ */ new ArrayBuffer(16);
	const iv = new Uint8Array(ivBuf);
	if (generationOverride !== void 0) {
		iv[0] = upperNonce8[7];
		iv[1] = upperNonce8[6];
		iv[2] = upperNonce8[5];
		iv[3] = upperNonce8[4];
		new DataView(ivBuf).setUint32(4, generationOverride, false);
	} else for (let i = 0; i < 8; i++) iv[i] = upperNonce8[7 - i];
	const blockIdx = BigInt(Math.floor(ncaAbsOffset / 16));
	new DataView(ivBuf).setBigUint64(8, blockIdx, false);
	return iv;
}
async function decryptNcaCtrRange(file, ncaFileStart, ctrKey, upperNonce8, relStartInNca, length, generationOverride) {
	if (length <= 0) return /* @__PURE__ */ new Uint8Array(0);
	const padFront = relStartInNca % 16;
	const alignedRelStart = relStartInNca - padFront;
	const totalRead = padFront + length;
	const absSliceStart = ncaFileStart + alignedRelStart;
	const sliceBuf = await file.slice(absSliceStart, absSliceStart + totalRead).arrayBuffer();
	const iv = makeNcaCtrIv(upperNonce8, alignedRelStart, generationOverride);
	const decBuf = await crypto.subtle.decrypt({
		name: "AES-CTR",
		counter: iv,
		length: 128
	}, ctrKey, sliceBuf);
	return new Uint8Array(decBuf, padFront, length);
}
async function sha256Bytes(data) {
	const buf = data instanceof ArrayBuffer ? data : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
	const digest = await crypto.subtle.digest("SHA-256", buf);
	return new Uint8Array(digest);
}
// src/engines/switchTools.ts
function readU32LE(b, off) {
	return (b[off] | b[off + 1] << 8 | b[off + 2] << 16 | b[off + 3] << 24) >>> 0;
}
function readU64LE(b, off) {
	const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
	return Number(dv.getBigUint64(off, true));
}
function readU64LEBigInt(b, off) {
	return new DataView(b.buffer, b.byteOffset, b.byteLength).getBigUint64(off, true);
}
function writeU16LE(b, off, val) {
	b[off] = val & 255;
	b[off + 1] = val >>> 8 & 255;
}
function writeU32LE(b, off, val) {
	b[off] = val & 255;
	b[off + 1] = val >>> 8 & 255;
	b[off + 2] = val >>> 16 & 255;
	b[off + 3] = val >>> 24 & 255;
}
function writeU64LE(b, off, val) {
	new DataView(b.buffer, b.byteOffset, b.byteLength).setBigUint64(off, typeof val === "bigint" ? val : BigInt(val), true);
}
function readCString(table, offset) {
	let end = offset;
	while (end < table.length && table[end] !== 0) end++;
	return new TextDecoder("utf-8").decode(table.subarray(offset, end));
}
function bytesToHex(bytes) {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function alignUp(n, align) {
	const rem = n % align;
	return rem === 0 ? n : n + (align - rem);
}
async function readPfs0Entries(file) {
	if (file.size < 16) throw new Error("File too small to be a PFS0/NSP container.");
	const hdr = new Uint8Array(await file.slice(0, 16).arrayBuffer());
	if (String.fromCharCode(hdr[0], hdr[1], hdr[2], hdr[3]) !== "PFS0") throw new Error("Not a valid PFS0/NSP container (bad magic).");
	const fileCount = readU32LE(hdr, 4);
	const stringTableSize = readU32LE(hdr, 8);
	const entryTableSize = fileCount * 24;
	const dataRegionOffset = 16 + entryTableSize + stringTableSize;
	const metaBuf = new Uint8Array(await file.slice(16, dataRegionOffset).arrayBuffer());
	const entryBytes = metaBuf.subarray(0, entryTableSize);
	const stringBytes = metaBuf.subarray(entryTableSize);
	const entries = [];
	for (let i = 0; i < fileCount; i++) {
		const base = i * 24;
		const relOff = readU64LE(entryBytes, base);
		const size = readU64LE(entryBytes, base + 8);
		const nameOff = readU32LE(entryBytes, base + 16);
		entries.push({
			name: readCString(stringBytes, nameOff),
			offset: dataRegionOffset + relOff,
			size
		});
	}
	return entries;
}
async function readHfs0Entries(file, startOffset) {
	const baseHdr = new Uint8Array(await file.slice(startOffset, startOffset + 16).arrayBuffer());
	if (String.fromCharCode(baseHdr[0], baseHdr[1], baseHdr[2], baseHdr[3]) !== "HFS0") throw new Error("Invalid HFS0 magic.");
	const fileCount = readU32LE(baseHdr, 4);
	const stringTableSize = readU32LE(baseHdr, 8);
	const entryTableSize = fileCount * 64;
	const headerSize = 16 + entryTableSize + stringTableSize;
	const rest = new Uint8Array(await file.slice(startOffset + 16, startOffset + headerSize).arrayBuffer());
	const entryBytes = rest.subarray(0, entryTableSize);
	const stringBytes = rest.subarray(entryTableSize);
	const dataRegionOffset = startOffset + headerSize;
	const entries = [];
	for (let i = 0; i < fileCount; i++) {
		const base = i * 64;
		const relOff = readU64LE(entryBytes, base);
		const size = readU64LE(entryBytes, base + 8);
		const nameOff = readU32LE(entryBytes, base + 16);
		entries.push({
			name: readCString(stringBytes, nameOff),
			offset: dataRegionOffset + relOff,
			size
		});
	}
	return {
		entries,
		dataRegionOffset
	};
}
async function readXciEntries(file) {
	let headOffset = -1;
	const m100 = new Uint8Array(await file.slice(256, 260).arrayBuffer());
	if (String.fromCharCode(...m100) === "HEAD") headOffset = 256;
	else {
		const m1100 = new Uint8Array(await file.slice(4352, 4356).arrayBuffer());
		if (String.fromCharCode(...m1100) === "HEAD") headOffset = 4352;
	}
	if (headOffset === -1) throw new Error("Not a valid XCI container (bad header magic).");
	const secure = (await readHfs0Entries(file, readU64LE(new Uint8Array(await file.slice(headOffset + 48, headOffset + 56).arrayBuffer()), 0))).entries.find((e) => e.name === "secure");
	if (!secure) throw new Error("Secure partition not found in XCI.");
	return (await readHfs0Entries(file, secure.offset)).entries;
}
function buildAlignedPfs0Header(members) {
	const enc = new TextEncoder();
	const encodedNames = [];
	const nameOffsets = [];
	let stringLen = 0;
	for (const m of members) {
		nameOffsets.push(stringLen);
		const b = enc.encode(m.name);
		encodedNames.push(b);
		stringLen += b.length + 1;
	}
	const rem = (16 + members.length * 24 + stringLen) % 32;
	const alignPadding = rem === 0 ? 32 : 32 - rem;
	const stringTableSize = stringLen + alignPadding;
	const headerTotal = 16 + members.length * 24 + stringTableSize;
	const headerBuf = new Uint8Array(headerTotal);
	headerBuf[0] = 80;
	headerBuf[1] = 70;
	headerBuf[2] = 83;
	headerBuf[3] = 48;
	writeU32LE(headerBuf, 4, members.length);
	writeU32LE(headerBuf, 8, stringTableSize);
	writeU32LE(headerBuf, 12, 0);
	let runningOffset = 0;
	for (let i = 0; i < members.length; i++) {
		const base = 16 + i * 24;
		writeU64LE(headerBuf, base + 0, runningOffset);
		writeU64LE(headerBuf, base + 8, members[i].size);
		writeU32LE(headerBuf, base + 16, nameOffsets[i]);
		writeU32LE(headerBuf, base + 20, 0);
		runningOffset += members[i].size;
	}
	let strPos = 16 + members.length * 24;
	for (const b of encodedNames) {
		headerBuf.set(b, strPos);
		strPos += b.length + 1;
	}
	return headerBuf;
}
async function mergeSwitchPackages(files, onProgress, signal) {
	if (files.length < 2) throw new Error("Merging needs at least two NSP/XCI inputs.");
	const seenNames = /* @__PURE__ */ new Set();
	const members = [];
	for (let i = 0; i < files.length; i++) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const file = files[i];
		onProgress?.(`Reading ${file.name}`, i / files.length * .5);
		const entries = file.name.toLowerCase().endsWith(".xci") ? await readXciEntries(file) : await readPfs0Entries(file);
		for (const entry of entries) {
			if (seenNames.has(entry.name)) continue;
			seenNames.add(entry.name);
			members.push({
				name: entry.name,
				file,
				offset: entry.offset,
				size: entry.size
			});
		}
	}
	onProgress?.("Building merged PFS0 header...", .75);
	const blobParts = [buildAlignedPfs0Header(members).buffer];
	for (let i = 0; i < members.length; i++) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const m = members[i];
		blobParts.push(m.file.slice(m.offset, m.offset + m.size));
		onProgress?.(`Assembling ${m.name}`, .75 + (i + 1) / members.length * .25);
	}
	const baseFile = files[0].name;
	const dot = baseFile.lastIndexOf(".");
	const stem = dot === -1 ? baseFile : baseFile.slice(0, dot);
	return {
		outputBlob: new Blob(blobParts, { type: "application/octet-stream" }),
		outputName: `${stem}-merged.nsp`,
		memberCount: members.length,
		sourceCount: files.length
	};
}
function parseNcaSection(header, i) {
	const tblOff = 576 + i * 16;
	const startSec = readU32LE(header, tblOff);
	const endSec = readU32LE(header, tblOff + 4);
	if (startSec === 0 && endSec === 0) return null;
	const fsHdr = header.subarray(1024 + i * 512, 1024 + (i + 1) * 512);
	const fsType = fsHdr[2];
	const hashType = fsHdr[3];
	const encryptionType = fsHdr[4];
	let pfs0Offset = 0;
	let pfs0Size = 0;
	let ivfcRelOffset = 0;
	let ivfcDataSize = 0;
	if (fsType === 1 && hashType === 2) {
		pfs0Offset = readU64LE(fsHdr, 64);
		pfs0Size = readU64LE(fsHdr, 72);
	} else if (fsType === 0 && hashType === 3) {
		const numLevels = readU32LE(fsHdr, 20);
		const lvlOff = 24 + Math.max(0, Math.min(5, numLevels - 2)) * 24;
		ivfcRelOffset = readU64LE(fsHdr, lvlOff);
		ivfcDataSize = readU64LE(fsHdr, lvlOff + 8);
	}
	const indirectOffset = readU64LE(fsHdr, 256);
	const indirectSize = readU64LE(fsHdr, 264);
	const aesCtrExOffset = readU64LE(fsHdr, 288);
	const aesCtrExSize = readU64LE(fsHdr, 296);
	const upperNonce8 = fsHdr.slice(320, 328);
	return {
		index: i,
		startOffset: startSec * 512,
		endOffset: endSec * 512,
		fsType,
		hashType,
		encryptionType,
		pfs0Offset,
		pfs0Size,
		ivfcRelOffset,
		ivfcDataSize,
		indirectOffset,
		indirectSize,
		aesCtrExOffset,
		aesCtrExSize,
		upperNonce8
	};
}
async function parseProgramNca(file, ncaFileStart, ncaSize, prodKeys, headerKey, ticketMap) {
	if (ncaSize < 3072) return null;
	const header = decryptNcaHeader(new Uint8Array(await file.slice(ncaFileStart, ncaFileStart + 3072).arrayBuffer()), headerKey);
	if (header[517] !== 0) return null;
	const kaekIndex = header[519];
	const titleIdHex = readU64LEBigInt(header, 528).toString(16).padStart(16, "0");
	const masterKeyIdx = Math.max(0, Math.max(header[518], header[544]) - 1);
	const rightsId = header.subarray(560, 576);
	const hasRightsId = rightsId.some((b) => b !== 0);
	let rawCtrKey = null;
	if (hasRightsId) {
		const rightsHex = bytesToHex(rightsId);
		const encTitleKey = ticketMap.get(rightsHex);
		if (!encTitleKey) throw new Error(`Missing .tik ticket for title rights ID ${rightsHex}. Make sure the full NSP is provided.`);
		rawCtrKey = aes128DecryptBlock(deriveTitleKek(prodKeys, masterKeyIdx), encTitleKey);
	} else rawCtrKey = aes128DecryptBlock(deriveKeyAreaKey(prodKeys, kaekIndex, masterKeyIdx), header.subarray(800, 816));
	let exefsSection = null;
	let romfsSection = null;
	for (let i = 0; i < 4; i++) {
		const sec = parseNcaSection(header, i);
		if (!sec) continue;
		if (sec.fsType === 1 && sec.hashType === 2 && !exefsSection) exefsSection = sec;
		else if (sec.fsType === 0 && sec.hashType === 3 && !romfsSection) romfsSection = sec;
	}
	const needsCrypto = exefsSection && exefsSection.encryptionType !== 1 || romfsSection && romfsSection.encryptionType !== 1;
	const ctrKey = needsCrypto && rawCtrKey ? await importAesCtrKey(rawCtrKey) : null;
	return {
		file,
		ncaFileStart,
		ncaSize,
		titleIdHex,
		rawCtrKey: needsCrypto ? rawCtrKey : null,
		ctrKey,
		exefsSection,
		romfsSection,
		isUpdateBktr: romfsSection?.encryptionType === 4
	};
}
async function readNcaSectionSlice(nca, sec, relOffsetInSec, length, generationOverride) {
	if (length <= 0) return /* @__PURE__ */ new Uint8Array(0);
	const relInNca = sec.startOffset + relOffsetInSec;
	if (sec.encryptionType === 1 || !nca.ctrKey) {
		const abs = nca.ncaFileStart + relInNca;
		return new Uint8Array(await nca.file.slice(abs, abs + length).arrayBuffer());
	}
	return decryptNcaCtrRange(nca.file, nca.ncaFileStart, nca.ctrKey, sec.upperNonce8, relInNca, length, generationOverride);
}
async function parseBktrIndirectBuckets(nca, sec) {
	if (sec.indirectSize < 16384) return [];
	const tableBytes = await readNcaSectionSlice(nca, sec, sec.indirectOffset, sec.indirectSize);
	const bucketCount = readU32LE(tableBytes, 4);
	const bucketStarts = [];
	for (let i = 0; i < bucketCount; i++) bucketStarts.push(readU64LE(tableBytes, 16 + i * 8));
	const buckets = [];
	for (let b = 0; b < bucketCount; b++) {
		const base = 16384 + b * 16384;
		if (base + 16 > tableBytes.length) break;
		const count = readU32LE(tableBytes, base + 4);
		const entries = [];
		for (let e = 0; e < count; e++) {
			const eOff = base + 16 + e * 20;
			if (eOff + 20 > tableBytes.length) break;
			entries.push({
				virtualOffset: readU64LE(tableBytes, eOff),
				physicalOffset: readU64LE(tableBytes, eOff + 8),
				isPatch: readU32LE(tableBytes, eOff + 16) !== 0
			});
		}
		buckets.push({
			startOffset: bucketStarts[b] ?? 0,
			entries
		});
	}
	return buckets;
}
async function parseBktrAesCtrExBuckets(nca, sec) {
	if (sec.aesCtrExSize < 16384) return [];
	const tableBytes = await readNcaSectionSlice(nca, sec, sec.aesCtrExOffset, sec.aesCtrExSize);
	const bucketCount = readU32LE(tableBytes, 4);
	const bucketStarts = [];
	for (let i = 0; i < bucketCount; i++) bucketStarts.push(readU64LE(tableBytes, 16 + i * 8));
	const buckets = [];
	for (let b = 0; b < bucketCount; b++) {
		const base = 16384 + b * 16384;
		if (base + 16 > tableBytes.length) break;
		const count = readU32LE(tableBytes, base + 4);
		const entries = [];
		for (let e = 0; e < count; e++) {
			const eOff = base + 16 + e * 16;
			if (eOff + 16 > tableBytes.length) break;
			entries.push({
				offset: readU64LE(tableBytes, eOff),
				generation: readU32LE(tableBytes, eOff + 12)
			});
		}
		buckets.push({
			startOffset: bucketStarts[b] ?? 0,
			entries
		});
	}
	return buckets;
}
function findInBucketTree(buckets, getOffset, targetOffset) {
	if (buckets.length === 0) return null;
	let bIdx = 0;
	for (let i = 0; i < buckets.length; i++) if (buckets[i].startOffset <= targetOffset) bIdx = i;
	else break;
	const entries = buckets[bIdx].entries;
	if (entries.length === 0) return null;
	let lo = 0;
	let hi = entries.length - 1;
	let found = 0;
	while (lo <= hi) {
		const mid = lo + hi >> 1;
		if (getOffset(entries[mid]) <= targetOffset) {
			found = mid;
			lo = mid + 1;
		} else hi = mid - 1;
	}
	let nextOffset = Number.MAX_SAFE_INTEGER;
	if (found + 1 < entries.length) nextOffset = getOffset(entries[found + 1]);
	else if (bIdx + 1 < buckets.length && buckets[bIdx + 1].entries.length > 0) nextOffset = getOffset(buckets[bIdx + 1].entries[0]);
	return {
		entry: entries[found],
		nextOffset
	};
}
function createRomfsReader(baseNca, updateNca, indirectBuckets, ctrExBuckets) {
	if (!updateNca || !updateNca.isUpdateBktr || !updateNca.romfsSection) {
		const nca = updateNca ?? baseNca;
		const sec = nca.romfsSection;
		return async (romfsOffset, length) => readNcaSectionSlice(nca, sec, sec.ivfcRelOffset + romfsOffset, length);
	}
	if (!baseNca || !baseNca.romfsSection) throw new Error("Update NCA requires the Base game NSP/XCI to extract RomFS.");
	const baseSec = baseNca.romfsSection;
	const updSec = updateNca.romfsSection;
	const updRomfsBase = updSec.ivfcRelOffset;
	return async (romfsOffset, length) => {
		const out = new Uint8Array(length);
		let pos = 0;
		while (pos < length) {
			const curVirt = updRomfsBase + romfsOffset + pos;
			const ind = findInBucketTree(indirectBuckets, (e) => e.virtualOffset, curVirt);
			if (!ind) {
				const chunk = await readNcaSectionSlice(baseNca, baseSec, baseSec.ivfcRelOffset + romfsOffset + pos, length - pos);
				out.set(chunk, pos);
				break;
			}
			const delta = curVirt - ind.entry.virtualOffset;
			const avail = Math.min(length - pos, ind.nextOffset - curVirt);
			if (avail <= 0) break;
			if (!ind.entry.isPatch) {
				const chunk = await readNcaSectionSlice(baseNca, baseSec, ind.entry.physicalOffset + delta, avail);
				if (chunk.length === 0) break;
				out.set(chunk, pos);
				pos += chunk.length;
			} else {
				const secRel = ind.entry.physicalOffset + delta;
				const genHit = findInBucketTree(ctrExBuckets, (e) => e.offset, secRel);
				const subLen = genHit ? Math.min(avail, genHit.nextOffset - secRel) : avail;
				if (subLen <= 0) break;
				const generation = genHit ? genHit.entry.generation : 0;
				const chunk = await readNcaSectionSlice(updateNca, updSec, secRel, subLen, generation);
				if (chunk.length === 0) break;
				out.set(chunk, pos);
				pos += chunk.length;
			}
		}
		return out;
	};
}
var SwitchWorkerPool = class {
	workers = [];
	busy = [];
	queue = [];
	inflight = /* @__PURE__ */ new Map();
	nextJobId = 1;
	terminated = false;
	constructor(count) {
		for (let i = 0; i < count; i++) {
			const w = new Worker(new URL(
				/* @vite-ignore */
				"/assets/switchWorker-Ps5ZjPzV.js",
				"" + import.meta.url
			), { type: "module" });
			w.onmessage = (ev) => {
				const res = ev.data;
				const entry = this.inflight.get(res.jobId);
				if (!entry) return;
				this.inflight.delete(res.jobId);
				this.busy[entry.workerIdx] = false;
				if (res.kind === "error") entry.reject(new Error(res.message));
				else entry.resolve(res);
				this.pump();
			};
			w.onerror = (err) => {
				const msg = err instanceof ErrorEvent ? err.message : "Switch worker error";
				for (const [id, entry] of this.inflight) if (entry.workerIdx === i) {
					this.inflight.delete(id);
					entry.reject(new Error(msg));
				}
				this.busy[i] = false;
				this.pump();
			};
			this.workers.push(w);
			this.busy.push(false);
		}
	}
	get size() {
		return this.workers.length;
	}
	pump() {
		if (this.terminated) return;
		for (let i = 0; i < this.workers.length; i++) {
			if (this.busy[i] || this.queue.length === 0) continue;
			const item = this.queue.shift();
			this.busy[i] = true;
			this.inflight.set(item.job.jobId, {
				workerIdx: i,
				resolve: item.resolve,
				reject: item.reject
			});
			this.workers[i].postMessage(item.job, item.transfer);
		}
	}
	run(job, transfer = []) {
		if (this.terminated) return Promise.reject(new DOMException("Cancelled", "AbortError"));
		job.jobId = this.nextJobId++;
		return new Promise((resolve, reject) => {
			this.queue.push({
				job,
				transfer,
				resolve,
				reject
			});
			this.pump();
		});
	}
	terminate() {
		if (this.terminated) return;
		this.terminated = true;
		for (const w of this.workers) w.terminate();
		this.workers = [];
		for (const q of this.queue) q.reject(new DOMException("Cancelled", "AbortError"));
		this.queue = [];
		for (const entry of this.inflight.values()) entry.reject(new DOMException("Cancelled", "AbortError"));
		this.inflight.clear();
	}
};
function getDesiredWorkerCount() {
	const hc = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
	return Math.max(2, Math.min(4, hc));
}
function buildZipLfh(nameBytes, size, crcVal, zip64) {
	const MAX_U32 = 0xffffffff;
	const extraLen = zip64 ? 20 : 0;
	const lfh = new Uint8Array(30 + nameBytes.length + extraLen);
	writeU32LE(lfh, 0, 67324752);
	writeU16LE(lfh, 4, zip64 ? 45 : 20);
	writeU16LE(lfh, 6, 2048);
	writeU16LE(lfh, 8, 0);
	writeU32LE(lfh, 14, crcVal);
	writeU32LE(lfh, 18, zip64 ? MAX_U32 : size);
	writeU32LE(lfh, 22, zip64 ? MAX_U32 : size);
	writeU16LE(lfh, 26, nameBytes.length);
	writeU16LE(lfh, 28, extraLen);
	lfh.set(nameBytes, 30);
	if (zip64) {
		const ex = 30 + nameBytes.length;
		writeU16LE(lfh, ex, 1);
		writeU16LE(lfh, ex + 2, 16);
		writeU64LE(lfh, ex + 4, size);
		writeU64LE(lfh, ex + 12, size);
	}
	return lfh;
}
function resolveRomfsSegments(romfsOffset, length, baseNca, updateNca, indirectBuckets, ctrExBuckets) {
	if (length <= 0) return [];
	if (!updateNca || !updateNca.isUpdateBktr || !updateNca.romfsSection) {
		const nca = updateNca ?? baseNca;
		const sec = nca.romfsSection;
		return [{
			file: nca.file,
			ncaFileStart: nca.ncaFileStart,
			rawKey16: sec.encryptionType === 1 ? null : nca.rawCtrKey,
			upperNonce8: sec.upperNonce8,
			relInNca: sec.startOffset + sec.ivfcRelOffset + romfsOffset,
			length
		}];
	}
	const baseSec = baseNca.romfsSection;
	const updSec = updateNca.romfsSection;
	const updRomfsBase = updSec.ivfcRelOffset;
	const segs = [];
	let pos = 0;
	while (pos < length) {
		const curVirt = updRomfsBase + romfsOffset + pos;
		const ind = findInBucketTree(indirectBuckets, (e) => e.virtualOffset, curVirt);
		if (!ind) {
			const rem = length - pos;
			segs.push({
				file: baseNca.file,
				ncaFileStart: baseNca.ncaFileStart,
				rawKey16: baseSec.encryptionType === 1 ? null : baseNca.rawCtrKey,
				upperNonce8: baseSec.upperNonce8,
				relInNca: baseSec.startOffset + baseSec.ivfcRelOffset + romfsOffset + pos,
				length: rem
			});
			break;
		}
		const delta = curVirt - ind.entry.virtualOffset;
		const avail = Math.min(length - pos, ind.nextOffset - curVirt);
		if (avail <= 0) break;
		if (!ind.entry.isPatch) {
			segs.push({
				file: baseNca.file,
				ncaFileStart: baseNca.ncaFileStart,
				rawKey16: baseSec.encryptionType === 1 ? null : baseNca.rawCtrKey,
				upperNonce8: baseSec.upperNonce8,
				relInNca: baseSec.startOffset + ind.entry.physicalOffset + delta,
				length: avail
			});
			pos += avail;
		} else {
			const secRel = ind.entry.physicalOffset + delta;
			const genHit = findInBucketTree(ctrExBuckets, (e) => e.offset, secRel);
			const subLen = genHit ? Math.min(avail, genHit.nextOffset - secRel) : avail;
			if (subLen <= 0) break;
			const generation = genHit ? genHit.entry.generation : 0;
			segs.push({
				file: updateNca.file,
				ncaFileStart: updateNca.ncaFileStart,
				rawKey16: updSec.encryptionType === 1 ? null : updateNca.rawCtrKey,
				upperNonce8: updSec.upperNonce8,
				generation,
				relInNca: updSec.startOffset + secRel,
				length: subLen
			});
			pos += subLen;
		}
	}
	return segs;
}
/**
* Extracts ExeFS (`exefs/...`) and RomFS (`romfs/...`) from a Base .nsp/.xci
* (with optional Update .nsp BKTR patch applied!) into a fast STORE ZIP64 archive.
*/
async function extractSwitchExeFsRomFsZip(files, prodKeysText, onProgress, signal) {
	if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
	if (files.length === 0) throw new Error("No Switch NSP/XCI files provided.");
	const prodKeys = parseProdKeysMap(prodKeysText);
	const headerKey = prodKeys.get("header_key");
	if (!headerKey || headerKey.length < 32) throw new Error("header_key missing or invalid in prod.keys.");
	onProgress?.("Scanning containers & tickets...", .04);
	const ticketMap = /* @__PURE__ */ new Map();
	const ncaRefs = [];
	for (const file of files) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const entries = file.name.toLowerCase().endsWith(".xci") ? await readXciEntries(file) : await readPfs0Entries(file);
		for (const e of entries) {
			const lower = e.name.toLowerCase();
			if (lower.endsWith(".tik") && e.size >= 704) {
				const tikBuf = new Uint8Array(await file.slice(e.offset, e.offset + 704).arrayBuffer());
				const rightsHex = bytesToHex(tikBuf.subarray(672, 688));
				ticketMap.set(rightsHex, tikBuf.slice(384, 400));
			} else if (lower.endsWith(".nca")) ncaRefs.push({
				file,
				offset: e.offset,
				size: e.size,
				name: e.name
			});
		}
	}
	const programNcas = [];
	for (const ref of ncaRefs) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const parsed = await parseProgramNca(ref.file, ref.offset, ref.size, prodKeys, headerKey, ticketMap);
		if (parsed) programNcas.push(parsed);
	}
	if (programNcas.length === 0) throw new Error("No Program NCA found inside the selected NSP/XCI files.");
	const baseNca = programNcas.find((n) => !n.isUpdateBktr) ?? null;
	const updateNca = programNcas.find((n) => n.isUpdateBktr) ?? null;
	if (updateNca && !baseNca) throw new Error("Only an Update NCA was detected. Please include the Base game NSP/XCI along with the Update NSP.");
	const activeExeFsNca = updateNca?.exefsSection ? updateNca : baseNca;
	const baseName = files[0].name;
	const dot = baseName.lastIndexOf(".");
	const stem = dot === -1 ? baseName : baseName.slice(0, dot);
	const plannedEntries = [];
	if (activeExeFsNca?.exefsSection) {
		const sec = activeExeFsNca.exefsSection;
		onProgress?.("Reading ExeFS...", .08);
		const pfsHdrPrefix = await readNcaSectionSlice(activeExeFsNca, sec, sec.pfs0Offset, 16);
		if (String.fromCharCode(pfsHdrPrefix[0], pfsHdrPrefix[1], pfsHdrPrefix[2], pfsHdrPrefix[3]) === "PFS0") {
			const fCount = readU32LE(pfsHdrPrefix, 4);
			const strSize = readU32LE(pfsHdrPrefix, 8);
			const metaSize = fCount * 24 + strSize;
			const metaBuf = await readNcaSectionSlice(activeExeFsNca, sec, sec.pfs0Offset + 16, metaSize);
			const dataBase = sec.pfs0Offset + 16 + metaSize;
			for (let i = 0; i < fCount; i++) {
				if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
				const off = readU64LE(metaBuf, i * 24);
				const size = readU64LE(metaBuf, i * 24 + 8);
				const nameOff = readU32LE(metaBuf, i * 24 + 16);
				const fName = readCString(metaBuf.subarray(fCount * 24), nameOff);
				plannedEntries.push({
					archivePath: `exefs/${fName}`,
					size,
					segments: size > 0 ? [{
						file: activeExeFsNca.file,
						ncaFileStart: activeExeFsNca.ncaFileStart,
						rawKey16: sec.encryptionType === 1 ? null : activeExeFsNca.rawCtrKey,
						upperNonce8: sec.upperNonce8,
						relInNca: sec.startOffset + dataBase + off,
						length: size
					}] : []
				});
			}
		}
	}
	if ((updateNca ?? baseNca).romfsSection) {
		onProgress?.(updateNca ? "Applying Update BKTR & indexing RomFS..." : "Indexing RomFS...", .14);
		let indirectBuckets = [];
		let ctrExBuckets = [];
		if (updateNca?.isUpdateBktr && updateNca.romfsSection) {
			indirectBuckets = await parseBktrIndirectBuckets(updateNca, updateNca.romfsSection);
			ctrExBuckets = await parseBktrAesCtrExBuckets(updateNca, updateNca.romfsSection);
		}
		const readRomfs = createRomfsReader(baseNca, updateNca, indirectBuckets, ctrExBuckets);
		const hdr = await readRomfs(0, 80);
		const dirMetaOff = readU64LE(hdr, 24);
		const dirMetaSize = readU64LE(hdr, 32);
		const fileMetaOff = readU64LE(hdr, 56);
		const fileMetaSize = readU64LE(hdr, 64);
		const dataOffset = readU64LE(hdr, 72);
		const [dirTable, fileTable] = await Promise.all([readRomfs(dirMetaOff, dirMetaSize), readRomfs(fileMetaOff, fileMetaSize)]);
		const collectedFiles = [];
		const utf8 = new TextDecoder("utf-8");
		const walkDir = (dirOff, prefix) => {
			let cur = dirOff;
			while (cur !== 0xffffffff && cur + 24 <= dirTable.length) {
				const nextSibling = readU32LE(dirTable, cur + 4);
				const firstChild = readU32LE(dirTable, cur + 8);
				const firstFile = readU32LE(dirTable, cur + 12);
				const nameSize = readU32LE(dirTable, cur + 20);
				const dirName = nameSize > 0 ? utf8.decode(dirTable.subarray(cur + 24, cur + 24 + nameSize)) : "";
				const dirPath = prefix ? dirName ? `${prefix}/${dirName}` : prefix : dirName;
				let fCur = firstFile;
				while (fCur !== 0xffffffff && fCur + 32 <= fileTable.length) {
					const fNext = readU32LE(fileTable, fCur + 4);
					const fOffset = readU64LE(fileTable, fCur + 8);
					const fSize = readU64LE(fileTable, fCur + 16);
					const fNameSize = readU32LE(fileTable, fCur + 28);
					const fName = utf8.decode(fileTable.subarray(fCur + 32, fCur + 32 + fNameSize));
					collectedFiles.push({
						relPath: dirPath ? `${dirPath}/${fName}` : fName,
						offset: dataOffset + fOffset,
						size: fSize
					});
					fCur = fNext;
				}
				if (firstChild !== 0xffffffff) walkDir(firstChild, dirPath);
				cur = dirOff === 0 ? 0xffffffff : nextSibling;
			}
		};
		walkDir(0, "");
		collectedFiles.sort((a, b) => a.offset - b.offset);
		for (const rf of collectedFiles) plannedEntries.push({
			archivePath: `romfs/${rf.relPath}`,
			size: rf.size,
			segments: resolveRomfsSegments(rf.offset, rf.size, baseNca, updateNca, indirectBuckets, ctrExBuckets)
		});
	}
	const MAX_U32 = 0xffffffff;
	const enc = new TextEncoder();
	let zipOffset = 0;
	let needsZip64 = false;
	let totalExportedBytes = 0;
	const cdMetas = new Array(plannedEntries.length);
	for (let i = 0; i < plannedEntries.length; i++) {
		const entry = plannedEntries[i];
		const nameBytes = enc.encode(`${stem}/${entry.archivePath}`);
		const sizeNeeds64 = entry.size >= MAX_U32;
		const offsetNeeds64 = zipOffset >= MAX_U32;
		if (sizeNeeds64 || offsetNeeds64) needsZip64 = true;
		const lfhSize = 30 + nameBytes.length + (sizeNeeds64 ? 20 : 0);
		const localOffset = zipOffset;
		zipOffset += lfhSize + entry.size;
		totalExportedBytes += entry.size;
		cdMetas[i] = {
			nameBytes,
			size: entry.size,
			sizeNeeds64,
			offsetNeeds64,
			localOffset,
			lfhSize,
			crc32: 0
		};
	}
	const SLAB_MAX_READ = 8388608;
	const SLAB_MAX_GAP = 131072;
	const SLAB_ENTRY_LIMIT = 4194304;
	const jobs = [];
	let idx = 0;
	let slotIdx = 0;
	while (idx < plannedEntries.length) {
		const first = plannedEntries[idx];
		const firstMeta = cdMetas[idx];
		if (first.segments.length === 1 && first.size <= SLAB_ENTRY_LIMIT) {
			const seg0 = first.segments[0];
			const slabAlignedStart = seg0.relInNca - seg0.relInNca % 16;
			let slabDataEnd = seg0.relInNca + seg0.length;
			let outByteSize = firstMeta.lfhSize + first.size;
			const slabEntries = [{
				entryIndex: idx,
				nameBytes: firstMeta.nameBytes,
				relInSlab: seg0.relInNca - slabAlignedStart,
				size: first.size,
				zip64: firstMeta.sizeNeeds64
			}];
			idx++;
			while (idx < plannedEntries.length) {
				const next = plannedEntries[idx];
				const nextMeta = cdMetas[idx];
				if (next.size === 0) {
					slabEntries.push({
						entryIndex: idx,
						nameBytes: nextMeta.nameBytes,
						relInSlab: 0,
						size: 0,
						zip64: nextMeta.sizeNeeds64
					});
					outByteSize += nextMeta.lfhSize;
					idx++;
					continue;
				}
				if (next.segments.length !== 1 || next.size > SLAB_ENTRY_LIMIT) break;
				const nSeg = next.segments[0];
				if (nSeg.file !== seg0.file || nSeg.ncaFileStart !== seg0.ncaFileStart || nSeg.rawKey16 !== seg0.rawKey16 || nSeg.upperNonce8 !== seg0.upperNonce8 || nSeg.generation !== seg0.generation) break;
				if (nSeg.relInNca < slabDataEnd) break;
				if (nSeg.relInNca - slabDataEnd > SLAB_MAX_GAP) break;
				const candidateEnd = nSeg.relInNca + nSeg.length;
				if (candidateEnd - slabAlignedStart > SLAB_MAX_READ) break;
				slabEntries.push({
					entryIndex: idx,
					nameBytes: nextMeta.nameBytes,
					relInSlab: nSeg.relInNca - slabAlignedStart,
					size: next.size,
					zip64: nextMeta.sizeNeeds64
				});
				slabDataEnd = candidateEnd;
				outByteSize += nextMeta.lfhSize + next.size;
				idx++;
			}
			jobs.push({
				kind: "slab",
				jobId: 0,
				slotIdx: slotIdx++,
				file: seg0.file,
				ncaFileStart: seg0.ncaFileStart,
				rawKey16: seg0.rawKey16,
				upperNonce8: seg0.upperNonce8,
				generation: seg0.generation,
				alignedRelInNca: slabAlignedStart,
				readLength: slabDataEnd - slabAlignedStart,
				outByteSize,
				entries: slabEntries
			});
		} else {
			jobs.push({
				kind: "fileStream",
				jobId: 0,
				slotIdx: slotIdx++,
				entryIndex: idx,
				nameBytes: firstMeta.nameBytes,
				totalSize: first.size,
				zip64: firstMeta.sizeNeeds64,
				segments: first.segments
			});
			idx++;
		}
	}
	const dataParts = new Array(slotIdx);
	let processedBytes = 0;
	let completedJobs = 0;
	let lastUiUpdate = 0;
	const totalJobs = Math.max(1, jobs.length);
	const reportProgress = (force = false) => {
		const now = Date.now();
		if (!force && now - lastUiUpdate < 100) return;
		lastUiUpdate = now;
		const frac = totalExportedBytes > 0 ? Math.min(.98, .16 + processedBytes / totalExportedBytes * .82) : .16 + completedJobs / totalJobs * .82;
		onProgress?.(`${completedJobs}/${jobs.length} · ${Math.round(processedBytes / Math.max(1, totalExportedBytes) * 100)}%`, frac);
	};
	if (typeof Worker !== "undefined" && jobs.length > 0) {
		const pool = new SwitchWorkerPool(Math.min(getDesiredWorkerCount(), jobs.length));
		const onAbort = () => pool.terminate();
		signal?.addEventListener("abort", onAbort, { once: true });
		try {
			await Promise.all(jobs.map(async (job) => {
				const res = await pool.run(job);
				if (res.kind === "slabResult") {
					dataParts[res.slotIdx] = new Blob([res.packedBuffer]);
					for (const c of res.crcEntries) cdMetas[c.entryIndex].crc32 = c.crc32;
					processedBytes += res.bytesDone;
				} else if (res.kind === "fileStreamResult") {
					dataParts[res.slotIdx] = new Blob(res.buffers);
					cdMetas[res.entryIndex].crc32 = res.crc32;
					processedBytes += res.bytesDone;
				}
				completedJobs++;
				reportProgress();
			}));
		} finally {
			signal?.removeEventListener("abort", onAbort);
			pool.terminate();
		}
	} else {
		const keyCache = /* @__PURE__ */ new Map();
		const decryptSeg = async (seg, off, len) => {
			if (len <= 0) return /* @__PURE__ */ new Uint8Array(0);
			if (!seg.rawKey16) return new Uint8Array(await seg.file.slice(seg.ncaFileStart + off, seg.ncaFileStart + off + len).arrayBuffer());
			const hex = bytesToHex(seg.rawKey16);
			let key = keyCache.get(hex);
			if (!key) {
				key = await importAesCtrKey(seg.rawKey16);
				keyCache.set(hex, key);
			}
			return decryptNcaCtrRange(seg.file, seg.ncaFileStart, key, seg.upperNonce8, off, len, seg.generation);
		};
		for (const job of jobs) {
			if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
			if (job.kind === "slab") {
				const dec = await decryptSeg({
					file: job.file,
					ncaFileStart: job.ncaFileStart,
					rawKey16: job.rawKey16,
					upperNonce8: job.upperNonce8,
					generation: job.generation,
					relInNca: job.alignedRelInNca,
					length: job.readLength
				}, job.alignedRelInNca, job.readLength);
				const out = new Uint8Array(job.outByteSize);
				let cur = 0;
				for (const e of job.entries) {
					const crc = new Crc32();
					if (e.size > 0) crc.update(dec, e.relInSlab, e.relInSlab + e.size);
					cdMetas[e.entryIndex].crc32 = crc.value;
					const lfh = buildZipLfh(e.nameBytes, e.size, crc.value, e.zip64);
					out.set(lfh, cur);
					cur += lfh.length;
					if (e.size > 0) {
						out.set(dec.subarray(e.relInSlab, e.relInSlab + e.size), cur);
						cur += e.size;
						processedBytes += e.size;
					}
				}
				dataParts[job.slotIdx] = new Blob([out.buffer]);
			} else if (job.kind === "fileStream") {
				const crc = new Crc32();
				const bufs = [];
				for (const seg of job.segments) for (let p = 0; p < seg.length; p += SLAB_MAX_READ) {
					const take = Math.min(SLAB_MAX_READ, seg.length - p);
					const dec = await decryptSeg(seg, seg.relInNca + p, take);
					crc.update(dec);
					bufs.push(dec.slice().buffer);
				}
				cdMetas[job.entryIndex].crc32 = crc.value;
				const lfh = buildZipLfh(job.nameBytes, job.totalSize, crc.value, job.zip64);
				dataParts[job.slotIdx] = new Blob([lfh.buffer, ...bufs]);
				processedBytes += job.totalSize;
			}
			completedJobs++;
			reportProgress();
		}
	}
	reportProgress(true);
	onProgress?.("Finalizing archive...", .99);
	const cdStartOffset = zipOffset;
	if (cdStartOffset >= MAX_U32 || cdMetas.length >= 65535) needsZip64 = true;
	let cdTotalSize = 0;
	const cdRecords = new Array(cdMetas.length);
	for (let i = 0; i < cdMetas.length; i++) {
		const m = cdMetas[i];
		const cdZip64Fields = [];
		if (m.sizeNeeds64) cdZip64Fields.push(m.size, m.size);
		if (m.offsetNeeds64) cdZip64Fields.push(m.localOffset);
		const cdExtraLen = cdZip64Fields.length > 0 ? 4 + cdZip64Fields.length * 8 : 0;
		const cd = new Uint8Array(46 + m.nameBytes.length + cdExtraLen);
		writeU32LE(cd, 0, 33639248);
		writeU16LE(cd, 4, 45);
		writeU16LE(cd, 6, m.sizeNeeds64 || m.offsetNeeds64 ? 45 : 20);
		writeU16LE(cd, 8, 2048);
		writeU16LE(cd, 10, 0);
		writeU32LE(cd, 16, m.crc32);
		writeU32LE(cd, 20, m.sizeNeeds64 ? MAX_U32 : m.size);
		writeU32LE(cd, 24, m.sizeNeeds64 ? MAX_U32 : m.size);
		writeU16LE(cd, 28, m.nameBytes.length);
		writeU16LE(cd, 30, cdExtraLen);
		writeU32LE(cd, 42, m.offsetNeeds64 ? MAX_U32 : m.localOffset);
		cd.set(m.nameBytes, 46);
		if (cdExtraLen > 0) {
			const exOff = 46 + m.nameBytes.length;
			writeU16LE(cd, exOff, 1);
			writeU16LE(cd, exOff + 2, cdZip64Fields.length * 8);
			for (let k = 0; k < cdZip64Fields.length; k++) writeU64LE(cd, exOff + 4 + k * 8, cdZip64Fields[k]);
		}
		cdRecords[i] = cd.buffer;
		cdTotalSize += cd.length;
	}
	const tailParts = [new Blob(cdRecords)];
	if (needsZip64) {
		const zip64EocdOffset = cdStartOffset + cdTotalSize;
		const z64Eocd = /* @__PURE__ */ new Uint8Array(56);
		writeU32LE(z64Eocd, 0, 0x6064b50);
		writeU64LE(z64Eocd, 4, 44);
		writeU16LE(z64Eocd, 12, 45);
		writeU16LE(z64Eocd, 14, 45);
		writeU64LE(z64Eocd, 24, cdMetas.length);
		writeU64LE(z64Eocd, 32, cdMetas.length);
		writeU64LE(z64Eocd, 40, cdTotalSize);
		writeU64LE(z64Eocd, 48, cdStartOffset);
		tailParts.push(z64Eocd.buffer);
		const z64Loc = /* @__PURE__ */ new Uint8Array(20);
		writeU32LE(z64Loc, 0, 0x7064b50);
		writeU64LE(z64Loc, 8, zip64EocdOffset);
		writeU32LE(z64Loc, 16, 1);
		tailParts.push(z64Loc.buffer);
	}
	const eocd = /* @__PURE__ */ new Uint8Array(22);
	writeU32LE(eocd, 0, 0x6054b50);
	writeU16LE(eocd, 8, cdMetas.length >= 65535 ? 65535 : cdMetas.length);
	writeU16LE(eocd, 10, cdMetas.length >= 65535 ? 65535 : cdMetas.length);
	writeU32LE(eocd, 12, cdTotalSize >= MAX_U32 ? MAX_U32 : cdTotalSize);
	writeU32LE(eocd, 16, cdStartOffset >= MAX_U32 ? MAX_U32 : cdStartOffset);
	tailParts.push(eocd.buffer);
	return {
		outputBlob: new Blob([...dataParts, ...tailParts], { type: "application/zip" }),
		outputName: `${stem}_folder.zip`,
		entryCount: plannedEntries.length,
		totalBytes: totalExportedBytes,
		appliedUpdate: Boolean(updateNca)
	};
}
function calcRomfsHash(parentOffset, nameBytes) {
	let hash = (parentOffset ^ 0x75bcd15) >>> 0;
	for (let i = 0; i < nameBytes.length; i++) hash = ((hash >>> 5 | hash << 27) ^ nameBytes[i]) >>> 0;
	return hash;
}
function getHashTableSize(entryCount) {
	if (entryCount < 3) return 3;
	if (entryCount < 19) return entryCount | 1;
	let size = entryCount;
	while (size % 2 === 0 || size % 3 === 0 || size % 5 === 0 || size % 7 === 0 || size % 11 === 0 || size % 13 === 0 || size % 17 === 0) size++;
	return size;
}
async function computeBlobSha256Blocks(parts, totalSize, blockSize, onSlice, signal) {
	if (totalSize === 0) return /* @__PURE__ */ new Uint8Array(0);
	const fullBlob = new Blob(parts);
	const blockCount = Math.ceil(totalSize / blockSize);
	const hashes = new Uint8Array(blockCount * 32);
	const batchBlocks = 256;
	const batches = [];
	for (let bStart = 0; bStart < blockCount; bStart += batchBlocks) {
		const bEnd = Math.min(blockCount, bStart + batchBlocks);
		batches.push({
			bStart,
			byteStart: bStart * blockSize,
			byteEnd: Math.min(totalSize, bEnd * blockSize)
		});
	}
	let completedBytes = 0;
	let lastReport = 0;
	if (typeof Worker !== "undefined" && batches.length > 1) {
		const pool = new SwitchWorkerPool(Math.min(getDesiredWorkerCount(), batches.length));
		const onAbort = () => pool.terminate();
		signal?.addEventListener("abort", onAbort, { once: true });
		try {
			let nextIdx = 0;
			const runLane = async () => {
				while (nextIdx < batches.length) {
					if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
					const batch = batches[nextIdx++];
					const buf = await fullBlob.slice(batch.byteStart, batch.byteEnd).arrayBuffer();
					const res = await pool.run({
						kind: "sha256Batch",
						jobId: 0,
						blockOffset: batch.bStart,
						blockSize,
						buffer: buf,
						totalBytes: buf.byteLength
					}, [buf]);
					if (res.kind === "sha256Result") hashes.set(new Uint8Array(res.hashesBuffer), res.blockOffset * 32);
					completedBytes += batch.byteEnd - batch.byteStart;
					const now = Date.now();
					if (now - lastReport >= 100 || completedBytes >= totalSize) {
						lastReport = now;
						onSlice?.(completedBytes, totalSize);
					}
				}
			};
			const lanes = Array.from({ length: pool.size }, () => runLane());
			await Promise.all(lanes);
		} finally {
			signal?.removeEventListener("abort", onAbort);
			pool.terminate();
		}
		return hashes;
	}
	for (const batch of batches) {
		if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
		const rawBuf = await fullBlob.slice(batch.byteStart, batch.byteEnd).arrayBuffer();
		const src = new Uint8Array(rawBuf);
		const localCount = Math.ceil(src.length / blockSize);
		const promises = new Array(localCount);
		for (let b = 0; b < localCount; b++) {
			const start = b * blockSize;
			const end = Math.min(src.length, start + blockSize);
			if (end - start === blockSize) promises[b] = crypto.subtle.digest("SHA-256", src.subarray(start, end));
			else {
				const padded = new Uint8Array(blockSize);
				padded.set(src.subarray(start, end));
				promises[b] = crypto.subtle.digest("SHA-256", padded);
			}
		}
		const digests = await Promise.all(promises);
		for (let b = 0; b < localCount; b++) hashes.set(new Uint8Array(digests[b]), (batch.bStart + b) * 32);
		completedBytes += batch.byteEnd - batch.byteStart;
		onSlice?.(completedBytes, totalSize);
	}
	return hashes;
}
function buildRomfsMetadata(romfsFiles) {
	const enc = new TextEncoder();
	const dirs = [{
		name: "",
		nameBytes: /* @__PURE__ */ new Uint8Array(0),
		parentIdx: 0,
		metaOffset: 0,
		children: [],
		files: []
	}];
	const dirMap = /* @__PURE__ */ new Map([["", 0]]);
	const files = [];
	const ensureDir = (dirPath) => {
		if (!dirPath) return 0;
		const hit = dirMap.get(dirPath);
		if (hit !== void 0) return hit;
		const slash = dirPath.lastIndexOf("/");
		const parentPath = slash === -1 ? "" : dirPath.slice(0, slash);
		const baseName = slash === -1 ? dirPath : dirPath.slice(slash + 1);
		const parentIdx = ensureDir(parentPath);
		const idx = dirs.length;
		dirs.push({
			name: baseName,
			nameBytes: enc.encode(baseName),
			parentIdx,
			metaOffset: 0,
			children: [],
			files: []
		});
		dirs[parentIdx].children.push(idx);
		dirMap.set(dirPath, idx);
		return idx;
	};
	let dataCursor = 0;
	const fileParts = [];
	for (const rf of romfsFiles) {
		const clean = rf.relPath.replace(/^\/+/, "");
		const slash = clean.lastIndexOf("/");
		const dirPath = slash === -1 ? "" : clean.slice(0, slash);
		const baseName = slash === -1 ? clean : clean.slice(slash + 1);
		const parentDirIdx = ensureDir(dirPath);
		const alignedOffset = alignUp(dataCursor, 16);
		if (alignedOffset > dataCursor) fileParts.push(new Uint8Array(alignedOffset - dataCursor).buffer);
		const fIdx = files.length;
		files.push({
			name: baseName,
			nameBytes: enc.encode(baseName),
			parentDirIdx,
			metaOffset: 0,
			dataOffset: alignedOffset,
			size: rf.file.size,
			file: rf.file
		});
		dirs[parentDirIdx].files.push(fIdx);
		fileParts.push(rf.file);
		dataCursor = alignedOffset + rf.file.size;
	}
	const dataEndAligned = alignUp(dataCursor, 4);
	if (dataEndAligned > dataCursor) fileParts.push(new Uint8Array(dataEndAligned - dataCursor).buffer);
	let dirMetaLen = 0;
	for (const d of dirs) {
		d.metaOffset = dirMetaLen;
		dirMetaLen += alignUp(24 + d.nameBytes.length, 4);
	}
	let fileMetaLen = 0;
	for (const f of files) {
		f.metaOffset = fileMetaLen;
		fileMetaLen += alignUp(32 + f.nameBytes.length, 4);
	}
	const dirHashCount = getHashTableSize(dirs.length);
	const fileHashCount = getHashTableSize(files.length);
	const dirHashTable = new Uint8Array(dirHashCount * 4);
	dirHashTable.fill(255);
	const fileHashTable = new Uint8Array(fileHashCount * 4);
	fileHashTable.fill(255);
	const dirMetaBuf = new Uint8Array(dirMetaLen);
	for (let i = 0; i < dirs.length; i++) {
		const d = dirs[i];
		const off = d.metaOffset;
		const parentOff = dirs[d.parentIdx].metaOffset;
		const siblings = dirs[d.parentIdx].children;
		const myPos = siblings.indexOf(i);
		const nextSiblingOff = i === 0 || myPos === -1 || myPos + 1 >= siblings.length ? 0xffffffff : dirs[siblings[myPos + 1]].metaOffset;
		const firstChildOff = d.children.length > 0 ? dirs[d.children[0]].metaOffset : 0xffffffff;
		const firstFileOff = d.files.length > 0 ? files[d.files[0]].metaOffset : 0xffffffff;
		const hBucket = calcRomfsHash(parentOff, d.nameBytes) % dirHashCount;
		const prevHead = readU32LE(dirHashTable, hBucket * 4);
		writeU32LE(dirHashTable, hBucket * 4, off);
		writeU32LE(dirMetaBuf, off + 0, parentOff);
		writeU32LE(dirMetaBuf, off + 4, nextSiblingOff);
		writeU32LE(dirMetaBuf, off + 8, firstChildOff);
		writeU32LE(dirMetaBuf, off + 12, firstFileOff);
		writeU32LE(dirMetaBuf, off + 16, prevHead);
		writeU32LE(dirMetaBuf, off + 20, d.nameBytes.length);
		dirMetaBuf.set(d.nameBytes, off + 24);
	}
	const fileMetaBuf = new Uint8Array(fileMetaLen);
	for (let i = 0; i < files.length; i++) {
		const f = files[i];
		const off = f.metaOffset;
		const parentOff = dirs[f.parentDirIdx].metaOffset;
		const siblings = dirs[f.parentDirIdx].files;
		const myPos = siblings.indexOf(i);
		const nextSiblingOff = myPos === -1 || myPos + 1 >= siblings.length ? 0xffffffff : files[siblings[myPos + 1]].metaOffset;
		const hBucket = calcRomfsHash(parentOff, f.nameBytes) % fileHashCount;
		const prevHead = readU32LE(fileHashTable, hBucket * 4);
		writeU32LE(fileHashTable, hBucket * 4, off);
		writeU32LE(fileMetaBuf, off + 0, parentOff);
		writeU32LE(fileMetaBuf, off + 4, nextSiblingOff);
		writeU64LE(fileMetaBuf, off + 8, f.dataOffset);
		writeU64LE(fileMetaBuf, off + 16, f.size);
		writeU32LE(fileMetaBuf, off + 24, prevHead);
		writeU32LE(fileMetaBuf, off + 28, f.nameBytes.length);
		fileMetaBuf.set(f.nameBytes, off + 32);
	}
	const DATA_OFFSET = 512;
	const dirHashOff = DATA_OFFSET + dataEndAligned;
	const dirMetaOff = dirHashOff + dirHashTable.length;
	const fileHashOff = dirMetaOff + dirMetaBuf.length;
	const fileMetaOff = fileHashOff + fileHashTable.length;
	const totalRomfsSize = fileMetaOff + fileMetaBuf.length;
	const headerBuf = new Uint8Array(DATA_OFFSET);
	writeU64LE(headerBuf, 0, 80);
	writeU64LE(headerBuf, 8, dirHashOff);
	writeU64LE(headerBuf, 16, dirHashTable.length);
	writeU64LE(headerBuf, 24, dirMetaOff);
	writeU64LE(headerBuf, 32, dirMetaBuf.length);
	writeU64LE(headerBuf, 40, fileHashOff);
	writeU64LE(headerBuf, 48, fileHashTable.length);
	writeU64LE(headerBuf, 56, fileMetaOff);
	writeU64LE(headerBuf, 64, fileMetaBuf.length);
	writeU64LE(headerBuf, 72, DATA_OFFSET);
	const tailMetaBuf = new Uint8Array(dirHashTable.length + dirMetaBuf.length + fileHashTable.length + fileMetaBuf.length);
	let tPos = 0;
	tailMetaBuf.set(dirHashTable, tPos);
	tPos += dirHashTable.length;
	tailMetaBuf.set(dirMetaBuf, tPos);
	tPos += dirMetaBuf.length;
	tailMetaBuf.set(fileHashTable, tPos);
	tPos += fileHashTable.length;
	tailMetaBuf.set(fileMetaBuf, tPos);
	return {
		headerBuf,
		fileParts,
		tailMetaBuf,
		totalRomfsSize
	};
}
function buildNca3BaseHeader(contentType, titleId, ncaSize) {
	const hdr = /* @__PURE__ */ new Uint8Array(3072);
	hdr[512] = 78;
	hdr[513] = 67;
	hdr[514] = 65;
	hdr[515] = 51;
	hdr[516] = 0;
	hdr[517] = contentType;
	hdr[518] = 0;
	hdr[519] = 0;
	writeU64LE(hdr, 528, titleId);
	writeU64LE(hdr, 536, ncaSize);
	hdr[544] = 0;
	return hdr;
}
async function packFolderToNsp(files, folderName, onProgress, signal, prodKeysText) {
	if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
	const ignoredNames = /* @__PURE__ */ new Set([
		".ds_store",
		"thumbs.db",
		"desktop.ini"
	]);
	const exefsFiles = [];
	const romfsFiles = [];
	const rawMembers = [];
	const seenRaw = /* @__PURE__ */ new Set();
	for (const f of files) {
		const baseName = f.name;
		if (!baseName || baseName.startsWith("._") || ignoredNames.has(baseName.toLowerCase())) continue;
		const parts = (f.webkitRelativePath || baseName).replace(/\\/g, "/").split("/").filter(Boolean);
		const exIdx = parts.findIndex((p) => p.toLowerCase() === "exefs");
		const rmIdx = parts.findIndex((p) => p.toLowerCase() === "romfs");
		if (exIdx !== -1 && exIdx + 1 < parts.length) exefsFiles.push({
			name: parts.slice(exIdx + 1).join("/"),
			file: f
		});
		else if (rmIdx !== -1 && rmIdx + 1 < parts.length) romfsFiles.push({
			relPath: parts.slice(rmIdx + 1).join("/"),
			file: f
		});
		if (!seenRaw.has(baseName)) {
			seenRaw.add(baseName);
			rawMembers.push({
				name: baseName,
				file: f,
				size: f.size
			});
		}
	}
	const rawStem = (folderName || "switch-game").replace(/_folder$/i, "").trim() || "switch-game";
	if (exefsFiles.length === 0 && romfsFiles.length === 0) {
		if (rawMembers.length === 0) throw new Error("No Switch files found inside the selected folder.");
		rawMembers.sort((a, b) => a.name.localeCompare(b.name));
		onProgress?.("Building PFS0 header...", .35);
		const parts = [buildAlignedPfs0Header(rawMembers).buffer];
		let totalBytes = 0;
		for (let i = 0; i < rawMembers.length; i++) {
			if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
			const m = rawMembers[i];
			parts.push(m.file);
			totalBytes += m.size;
			onProgress?.(`${m.name} (${i + 1}/${rawMembers.length})`, .35 + (i + 1) / rawMembers.length * .65);
		}
		return {
			outputBlob: new Blob(parts, { type: "application/octet-stream" }),
			outputName: `${rawStem}.nsp`,
			entryCount: rawMembers.length,
			totalBytes,
			mode: "pfs0"
		};
	}
	let titleId = 72057594037993472n;
	const npdm = exefsFiles.find((f) => f.name.toLowerCase() === "main.npdm");
	if (npdm && npdm.file.size >= 128) {
		const npdmBytes = new Uint8Array(await npdm.file.slice(0, Math.min(npdm.file.size, 1024)).arrayBuffer());
		if (String.fromCharCode(npdmBytes[0], npdmBytes[1], npdmBytes[2], npdmBytes[3]) === "META") {
			const aciOff = readU32LE(npdmBytes, 112);
			if (aciOff + 24 <= npdmBytes.length && String.fromCharCode(npdmBytes[aciOff], npdmBytes[aciOff + 1], npdmBytes[aciOff + 2], npdmBytes[aciOff + 3]) === "ACI0") titleId = readU64LEBigInt(npdmBytes, aciOff + 16);
		}
	}
	const sectionParts = [];
	const plainHeader = buildNca3BaseHeader(0, titleId, 0);
	let cursor = 3072;
	if (exefsFiles.length > 0) {
		onProgress?.("Building ExeFS...", .12);
		exefsFiles.sort((a, b) => a.name.localeCompare(b.name));
		const exefsPfs0Hdr = buildAlignedPfs0Header(exefsFiles.map((e) => ({
			name: e.name,
			size: e.file.size
		})));
		const exefsPfs0Parts = [exefsPfs0Hdr.buffer, ...exefsFiles.map((e) => e.file)];
		const exefsPfs0Size = exefsPfs0Hdr.length + exefsFiles.reduce((s, e) => s + e.file.size, 0);
		const hashTable = await computeBlobSha256Blocks(exefsPfs0Parts, exefsPfs0Size, 65536, void 0, signal);
		const hashPad = alignUp(hashTable.length, 512);
		const hashBlock = new Uint8Array(hashPad);
		hashBlock.set(hashTable);
		const masterHash = await sha256Bytes(hashTable);
		const secStart = cursor;
		const secRawSize = hashPad + exefsPfs0Size;
		const secEndPad = alignUp(secRawSize, 512);
		const secEnd = secStart + secEndPad;
		sectionParts.push(hashBlock.buffer, ...exefsPfs0Parts);
		if (secEndPad > secRawSize) sectionParts.push(new Uint8Array(secEndPad - secRawSize).buffer);
		writeU32LE(plainHeader, 576, secStart / 512);
		writeU32LE(plainHeader, 580, secEnd / 512);
		writeU32LE(plainHeader, 584, 1);
		const fsHdr = plainHeader.subarray(1024, 1536);
		writeU16LE(fsHdr, 0, 2);
		fsHdr[2] = 1;
		fsHdr[3] = 2;
		fsHdr[4] = 1;
		fsHdr.set(masterHash, 8);
		writeU32LE(fsHdr, 40, 65536);
		writeU32LE(fsHdr, 44, 2);
		writeU64LE(fsHdr, 48, 0);
		writeU64LE(fsHdr, 56, hashTable.length);
		writeU64LE(fsHdr, 64, hashPad);
		writeU64LE(fsHdr, 72, exefsPfs0Size);
		cursor = secEnd;
	}
	if (romfsFiles.length > 0) {
		onProgress?.("Indexing RomFS & computing IVFC hashes...", .25);
		romfsFiles.sort((a, b) => a.relPath.localeCompare(b.relPath));
		const { headerBuf, fileParts, tailMetaBuf, totalRomfsSize } = buildRomfsMetadata(romfsFiles);
		const IVFC_BLOCK = 16384;
		const lvl5RawParts = [
			headerBuf.buffer,
			...fileParts,
			tailMetaBuf.buffer
		];
		const lvl5PaddedSize = alignUp(totalRomfsSize, IVFC_BLOCK);
		if (lvl5PaddedSize > totalRomfsSize) lvl5RawParts.push(new Uint8Array(lvl5PaddedSize - totalRomfsSize).buffer);
		const lvl4Hashes = await computeBlobSha256Blocks(lvl5RawParts, totalRomfsSize, IVFC_BLOCK, (done, tot) => onProgress?.("Hashing RomFS...", .28 + done / Math.max(1, tot) * .58), signal);
		const padLevel = (raw) => {
			const out = new Uint8Array(alignUp(raw.length, IVFC_BLOCK));
			out.set(raw);
			return out;
		};
		const hashLevel = async (raw) => {
			const count = Math.ceil(raw.length / IVFC_BLOCK);
			const promises = new Array(count);
			for (let i = 0; i < count; i++) {
				const s = raw.subarray(i * IVFC_BLOCK, Math.min(raw.length, (i + 1) * IVFC_BLOCK));
				if (s.length === IVFC_BLOCK) promises[i] = crypto.subtle.digest("SHA-256", s);
				else {
					const z = new Uint8Array(IVFC_BLOCK);
					z.set(s);
					promises[i] = crypto.subtle.digest("SHA-256", z);
				}
			}
			const digests = await Promise.all(promises);
			const out = new Uint8Array(count * 32);
			for (let i = 0; i < count; i++) out.set(new Uint8Array(digests[i]), i * 32);
			return out;
		};
		const lvl4Padded = padLevel(lvl4Hashes);
		const lvl3Padded = padLevel(await hashLevel(lvl4Padded));
		const lvl2Padded = padLevel(await hashLevel(lvl3Padded));
		const lvl1Padded = padLevel(await hashLevel(lvl2Padded));
		const lvl0Padded = padLevel(await hashLevel(lvl1Padded));
		const masterHash = await sha256Bytes(lvl0Padded);
		const secIdx = exefsFiles.length > 0 ? 1 : 0;
		const secStart = cursor;
		const levels = [
			lvl0Padded,
			lvl1Padded,
			lvl2Padded,
			lvl3Padded,
			lvl4Padded
		];
		let logOff = 0;
		const secHdrTbl = plainHeader.subarray(576 + secIdx * 16, 576 + (secIdx + 1) * 16);
		const fsHdr = plainHeader.subarray(1024 + secIdx * 512, 1024 + (secIdx + 1) * 512);
		writeU16LE(fsHdr, 0, 2);
		fsHdr[2] = 0;
		fsHdr[3] = 3;
		fsHdr[4] = 1;
		fsHdr[8] = 73;
		fsHdr[9] = 86;
		fsHdr[10] = 70;
		fsHdr[11] = 67;
		writeU32LE(fsHdr, 12, 131072);
		writeU32LE(fsHdr, 16, 32);
		writeU32LE(fsHdr, 20, 7);
		for (let l = 0; l < levels.length; l++) {
			const lvlOff = 24 + l * 24;
			writeU64LE(fsHdr, lvlOff, logOff);
			writeU64LE(fsHdr, lvlOff + 8, levels[l].length);
			writeU32LE(fsHdr, lvlOff + 16, 14);
			sectionParts.push(levels[l].buffer);
			logOff += levels[l].length;
		}
		writeU64LE(fsHdr, 144, logOff);
		writeU64LE(fsHdr, 152, totalRomfsSize);
		writeU32LE(fsHdr, 160, 14);
		fsHdr.set(masterHash, 192);
		sectionParts.push(...lvl5RawParts);
		const secEnd = secStart + alignUp(logOff + lvl5PaddedSize, 512);
		writeU32LE(secHdrTbl, 0, secStart / 512);
		writeU32LE(secHdrTbl, 4, secEnd / 512);
		writeU32LE(secHdrTbl, 8, 1);
		cursor = secEnd;
	}
	onProgress?.("Assembling Program NCA & CNMT...", .92);
	writeU64LE(plainHeader, 536, cursor);
	const headerKey = (prodKeysText ? parseProdKeysMap(prodKeysText) : null)?.get("header_key");
	const finalProgHeader = headerKey && headerKey.length >= 32 ? encryptNca3Header(plainHeader, headerKey) : plainHeader;
	const progNcaBlob = new Blob([finalProgHeader.buffer, ...sectionParts]);
	const progIdBytes = await sha256Bytes(finalProgHeader);
	const progNcaName = `${bytesToHex(progIdBytes.subarray(0, 16))}.nca`;
	const cnmtBuf = /* @__PURE__ */ new Uint8Array(104);
	writeU64LE(cnmtBuf, 0, titleId);
	writeU32LE(cnmtBuf, 8, 0);
	cnmtBuf[12] = 128;
	writeU16LE(cnmtBuf, 14, 16);
	writeU16LE(cnmtBuf, 16, 1);
	writeU64LE(cnmtBuf, 32, titleId + 2048n);
	cnmtBuf.set(progIdBytes.subarray(0, 16), 80);
	writeU32LE(cnmtBuf, 96, progNcaBlob.size & 0xffffffff);
	writeU16LE(cnmtBuf, 100, Math.floor(progNcaBlob.size / 4294967296));
	cnmtBuf[102] = 1;
	const cnmtPfsHdr = buildAlignedPfs0Header([{
		name: `Application_${titleId.toString(16).padStart(16, "0")}.cnmt`,
		size: cnmtBuf.length
	}]);
	const cnmtPfsSize = cnmtPfsHdr.length + cnmtBuf.length;
	const cnmtHashTbl = await computeBlobSha256Blocks([cnmtPfsHdr.buffer, cnmtBuf.buffer], cnmtPfsSize, 65536);
	const cnmtHashPadLen = alignUp(cnmtHashTbl.length, 512);
	const cnmtHashBlk = new Uint8Array(cnmtHashPadLen);
	cnmtHashBlk.set(cnmtHashTbl);
	const cnmtSecPad = alignUp(cnmtHashPadLen + cnmtPfsSize, 512);
	const cnmtNcaSize = 3072 + cnmtSecPad;
	const cnmtPlainHdr = buildNca3BaseHeader(1, titleId, cnmtNcaSize);
	writeU32LE(cnmtPlainHdr, 576, 6);
	writeU32LE(cnmtPlainHdr, 580, cnmtNcaSize / 512);
	writeU32LE(cnmtPlainHdr, 584, 1);
	const cnmtFs = cnmtPlainHdr.subarray(1024, 1536);
	writeU16LE(cnmtFs, 0, 2);
	cnmtFs[2] = 1;
	cnmtFs[3] = 2;
	cnmtFs[4] = 1;
	cnmtFs.set(await sha256Bytes(cnmtHashTbl), 8);
	writeU32LE(cnmtFs, 40, 65536);
	writeU32LE(cnmtFs, 44, 2);
	writeU64LE(cnmtFs, 48, 0);
	writeU64LE(cnmtFs, 56, cnmtHashTbl.length);
	writeU64LE(cnmtFs, 64, cnmtHashPadLen);
	writeU64LE(cnmtFs, 72, cnmtPfsSize);
	const finalCnmtHdr = headerKey && headerKey.length >= 32 ? encryptNca3Header(cnmtPlainHdr, headerKey) : cnmtPlainHdr;
	const cnmtTrailLen = cnmtSecPad - (cnmtHashPadLen + cnmtPfsSize);
	const cnmtNcaParts = [
		finalCnmtHdr.buffer,
		cnmtHashBlk.buffer,
		cnmtPfsHdr.buffer,
		cnmtBuf.buffer
	];
	if (cnmtTrailLen > 0) cnmtNcaParts.push(new Uint8Array(cnmtTrailLen).buffer);
	const cnmtNcaBlob = new Blob(cnmtNcaParts);
	const cnmtNcaName = `${bytesToHex((await sha256Bytes(finalCnmtHdr)).subarray(0, 16))}.cnmt.nca`;
	const nspHeader = buildAlignedPfs0Header([{
		name: progNcaName,
		size: progNcaBlob.size
	}, {
		name: cnmtNcaName,
		size: cnmtNcaBlob.size
	}]);
	const outputBlob = new Blob([
		nspHeader.buffer,
		progNcaBlob,
		cnmtNcaBlob
	], { type: "application/octet-stream" });
	onProgress?.(`${rawStem}.nsp`, 1);
	return {
		outputBlob,
		outputName: `${rawStem}.nsp`,
		entryCount: exefsFiles.length + romfsFiles.length,
		totalBytes: outputBlob.size,
		mode: "exefs-romfs"
	};
}
function validateProdKeys(text) {
	let keyCount = 0;
	let hasHeaderKey = false;
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.trim();
		if (!line || line.startsWith("#")) continue;
		const eq = line.indexOf("=");
		if (eq === -1) continue;
		const k = line.slice(0, eq).trim().toLowerCase();
		const v = line.slice(eq + 1).trim();
		if (/^[0-9a-fA-F]+$/.test(v)) {
			keyCount++;
			if (k === "header_key") hasHeaderKey = true;
		}
	}
	return {
		keyCount,
		hasHeaderKey
	};
}
// src/tabs/SwitchTab.tsx
var STORAGE_SWITCH_KEYS_TEXT = "finalrom_switch_keys_text_v1";
var STORAGE_SWITCH_KEYS_NAME = "finalrom_switch_keys_name_v1";
var SwitchTab = () => {
	const { locale, t, showError, showInfo, showSaved } = useApp();
	const [action, setAction] = (0, import_react.useState)("merge");
	const [mergeFiles, setMergeFiles] = (0, import_react.useState)([]);
	const [toFolderFiles, setToFolderFiles] = (0, import_react.useState)([]);
	const [fromFolderQueue, setFromFolderQueue] = (0, import_react.useState)([]);
	const [splitFiles, setSplitFiles] = (0, import_react.useState)([]);
	const [compressFiles, setCompressFiles] = (0, import_react.useState)([]);
	const [decompressFiles, setDecompressFiles] = (0, import_react.useState)([]);
	const [compressLevel, setCompressLevel] = (0, import_react.useState)(18);
	const [keysText, setKeysText] = (0, import_react.useState)(() => localStorage.getItem(STORAGE_SWITCH_KEYS_TEXT));
	const [keysName, setKeysName] = (0, import_react.useState)(() => localStorage.getItem(STORAGE_SWITCH_KEYS_NAME));
	const [keysValid, setKeysValid] = (0, import_react.useState)(() => {
		const raw = localStorage.getItem(STORAGE_SWITCH_KEYS_TEXT);
		return raw ? validateProdKeys(raw).hasHeaderKey : false;
	});
	const [running, setRunning] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)({
		message: "",
		fraction: 0
	});
	const [inspectModal, setInspectModal] = (0, import_react.useState)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const folderInputRef = (0, import_react.useRef)(null);
	const keysInputRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const onCleared = () => {
			setKeysText(null);
			setKeysName(null);
			setKeysValid(false);
		};
		window.addEventListener("finalrom-cache-cleared", onCleared);
		return () => window.removeEventListener("finalrom-cache-cleared", onCleared);
	}, []);
	const currentList = action === "merge" ? mergeFiles : action === "toFolder" ? toFolderFiles : action === "unmerge" ? splitFiles : action === "compress" ? compressFiles : decompressFiles;
	const setCurrentList = (updater) => {
		if (action === "merge") setMergeFiles(updater);
		else if (action === "toFolder") setToFolderFiles(updater);
		else if (action === "unmerge") setSplitFiles(updater);
		else if (action === "compress") setCompressFiles(updater);
		else setDecompressFiles(updater);
	};
	const allowedExtsFor = (act) => {
		switch (act) {
			case "merge":
			case "toFolder":
			case "compress": return ["nsp", "xci"];
			case "unmerge": return ["nsp"];
			case "decompress": return ["nsz", "xcz"];
			case "fromFolder": return [];
		}
	};
	const addFiles = (files) => {
		if (action === "fromFolder") return;
		const allowed = allowedExtsFor(action);
		const valid = files.filter((f) => allowed.includes(getExtension$1(f.name)));
		if (valid.length === 0) {
			if (files.length > 0) showError(t("errInvalidFileType"));
			return;
		}
		const added = [];
		setCurrentList((prev) => {
			const seen = new Set(prev.map((q) => `${q.file.name}:${q.file.size}`));
			for (const f of valid) {
				const key = `${f.name}:${f.size}`;
				if (!seen.has(key)) {
					seen.add(key);
					added.push({
						id: `${key}-${Math.random().toString(36).slice(2)}`,
						file: f
					});
				}
			}
			return [...prev, ...added];
		});
		for (const item of added) {
			const ext = getExtension$1(item.file.name);
			(ext === "xci" || ext === "xcz" ? readXciEntries(item.file) : readPfs0Entries(item.file)).then((entries) => {
				setCurrentList((prev) => prev.map((q) => q.id === item.id ? {
					...q,
					entries
				} : q));
			}).catch((err) => {
				setCurrentList((prev) => prev.map((q) => q.id === item.id ? {
					...q,
					error: err instanceof Error ? err.message : String(err)
				} : q));
			});
		}
	};
	const handleFolderDropped = (dropped) => {
		if (!dropped.name || dropped.files.length === 0) {
			showError(t("xboxNeedFolder"));
			return;
		}
		const totalBytes = dropped.files.reduce((s, f) => s + f.size, 0);
		setFromFolderQueue((prev) => [...prev, {
			id: `${dropped.name}-${Math.random().toString(36).slice(2)}`,
			name: dropped.name,
			files: dropped.files,
			totalBytes
		}]);
	};
	const handleFolderInput = (fileList) => {
		const files = Array.from(fileList);
		if (files.length === 0) return;
		const folderName = (files[0].webkitRelativePath || files[0].name).split("/")[0] || "switch-game";
		const totalBytes = files.reduce((s, f) => s + f.size, 0);
		setFromFolderQueue((prev) => [...prev, {
			id: `${folderName}-${Math.random().toString(36).slice(2)}`,
			name: folderName,
			files,
			totalBytes
		}]);
	};
	const handlePickKeys = async (file) => {
		try {
			const text = await file.text();
			const info = validateProdKeys(text);
			if (info.keyCount === 0) throw new Error("No valid keys found in prod.keys");
			localStorage.setItem(STORAGE_SWITCH_KEYS_TEXT, text);
			localStorage.setItem(STORAGE_SWITCH_KEYS_NAME, file.name);
			setKeysText(text);
			setKeysName(`${file.name} (${info.keyCount} keys)`);
			setKeysValid(info.hasHeaderKey);
		} catch (err) {
			showError(err instanceof Error ? err.message : String(err));
		}
	};
	const moveMergeItem = (idx, delta) => {
		const nextIdx = idx + delta;
		if (nextIdx < 0 || nextIdx >= mergeFiles.length) return;
		setMergeFiles((prev) => {
			const copy = [...prev];
			const [item] = copy.splice(idx, 1);
			copy.splice(nextIdx, 0, item);
			return copy;
		});
	};
	const handleMerge = async () => {
		if (mergeFiles.length < 2) return;
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setRunning(true);
		setProgress({
			message: t("statusMerging"),
			fraction: 0
		});
		const start = performance.now();
		try {
			const res = await mergeSwitchPackages(mergeFiles.map((m) => m.file), (message, fraction) => setProgress({
				message,
				fraction
			}), ctrl.signal);
			const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
			const dur = ((performance.now() - start) / 1e3).toFixed(2);
			showSaved(saved.savedPath || res.outputName, res.outputBlob, `${dur}s · ${res.memberCount} files`);
		} catch (err) {
			if (err.name !== "AbortError") showError(err instanceof Error ? err.message : String(err));
		} finally {
			setRunning(false);
			abortRef.current = null;
		}
	};
	const handleToFolder = async () => {
		if (toFolderFiles.length === 0) return;
		if (!keysText || !keysValid) {
			showError(t("switchKeysRequired"));
			return;
		}
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setRunning(true);
		setProgress({
			message: t("switchStatusUnpacking"),
			fraction: 0
		});
		const start = performance.now();
		try {
			const res = await extractSwitchExeFsRomFsZip(toFolderFiles.map((q) => q.file), keysText, (msg, frac) => setProgress({
				message: `${t("switchStatusUnpacking")} · ${msg}`,
				fraction: frac
			}), ctrl.signal);
			const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
			const dur = ((performance.now() - start) / 1e3).toFixed(2);
			showSaved(saved.savedPath || res.outputName, res.outputBlob, `${dur}s · ${res.entryCount} files${res.appliedUpdate ? " · Update applied" : ""}`);
		} catch (err) {
			if (err.name !== "AbortError") showError(err instanceof Error ? err.message : String(err));
		} finally {
			setRunning(false);
			abortRef.current = null;
		}
	};
	const handleFromFolder = async () => {
		if (fromFolderQueue.length === 0) return;
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setRunning(true);
		const total = fromFolderQueue.length;
		const start = performance.now();
		let ok = 0;
		let lastOut = null;
		try {
			for (let i = 0; i < total; i++) {
				if (ctrl.signal.aborted) break;
				const folder = fromFolderQueue[i];
				setProgress({
					message: `${t("switchStatusPacking")} (${i + 1}/${total})`,
					fraction: i / total
				});
				const res = await packFolderToNsp(folder.files, folder.name, (msg, frac) => setProgress({
					message: `${t("switchStatusPacking")} · ${msg}`,
					fraction: (i + frac) / total
				}), ctrl.signal, keysText ?? void 0);
				const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
				lastOut = {
					blob: res.outputBlob,
					name: saved.savedPath || res.outputName,
					count: res.entryCount
				};
				ok++;
			}
			if (!ctrl.signal.aborted && ok > 0) {
				const dur = ((performance.now() - start) / 1e3).toFixed(2);
				if (total === 1 && lastOut) showSaved(lastOut.name, lastOut.blob, `${dur}s · ${lastOut.count} files`);
				else showInfo(`${t("queueDoneSummary", {
					ok,
					total
				})} (${dur}s)`);
			}
		} catch (err) {
			if (err.name !== "AbortError") showError(err instanceof Error ? err.message : String(err));
		} finally {
			setRunning(false);
			abortRef.current = null;
		}
	};
	const hintText = action === "merge" ? t("switchMergeHint") : action === "toFolder" ? t("switchToFolderHint") : action === "fromFolder" ? t("switchFromFolderHint") : action === "unmerge" ? t("switchUnmergeHint") : action === "compress" ? t("switchCompressHint") : t("switchDecompressHint");
	const isFolderMode = action === "fromFolder";
	const queueEmpty = isFolderMode ? fromFolderQueue.length === 0 : currentList.length === 0;
	const showKeysCard = action === "toFolder" || action === "fromFolder" || action === "unmerge" || action === "compress";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DragDropZone, {
		hintText,
		onFilesDropped: isFolderMode ? void 0 : addFiles,
		onFolderDropped: isFolderMode ? handleFolderDropped : void 0,
		className: "flex h-full flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-3.5 p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "glass-segmented grid grid-cols-3 lg:grid-cols-6 gap-1 !rounded-3xl p-1.5",
					children: [
						{
							id: "merge",
							label: t("switchMergeTab"),
							icon: GitMerge
						},
						{
							id: "toFolder",
							label: t("switchToFolderTab"),
							icon: FolderOutput
						},
						{
							id: "fromFolder",
							label: t("switchFromFolderTab"),
							icon: FolderInput
						},
						{
							id: "unmerge",
							label: t("switchSplitTab"),
							icon: GitFork
						},
						{
							id: "compress",
							label: t("switchCompressTab"),
							icon: Minimize2
						},
						{
							id: "decompress",
							label: t("switchDecompressTab"),
							icon: Maximize2
						}
					].map((item) => {
						const Icon = item.icon;
						const selected = action === item.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: running,
							onClick: () => setAction(item.id),
							"data-active": selected,
							style: { color: selected ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
							className: "glass-segment-btn flex min-h-[38px] items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3.5 w-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
						}, item.id);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: fileInputRef,
							type: "file",
							multiple: true,
							accept: allowedExtsFor(action).map((e) => `.${e}`).join(","),
							className: "hidden",
							onChange: (e) => {
								if (e.target.files) addFiles(Array.from(e.target.files));
								e.target.value = "";
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: folderInputRef,
							type: "file",
							multiple: true,
							webkitdirectory: "",
							className: "hidden",
							onChange: (e) => {
								if (e.target.files) handleFolderInput(e.target.files);
								e.target.value = "";
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: running,
							onClick: () => isFolderMode ? folderInputRef.current?.click() : fileInputRef.current?.click(),
							className: "m3-filled-btn",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), isFolderMode ? t("xboxAddFolder") : t("btnBrowse")]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: running || queueEmpty,
							onClick: () => isFolderMode ? setFromFolderQueue([]) : setCurrentList(() => []),
							className: "m3-outlined-btn",
							children: t("btnClearQueue")
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[170px]",
					children: queueEmpty ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-full min-h-[160px] flex-col items-center justify-center gap-2 p-4 text-center text-sm",
						style: { color: "var(--md-on-surface-variant)" },
						children: action === "toFolder" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderOutput, { className: "h-10 w-10 opacity-55" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md",
							children: t("switchEmptyToFolder")
						})] }) : action === "fromFolder" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderInput, { className: "h-10 w-10 opacity-55" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md",
							children: t("switchEmptyFromFolder")
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("errNoFileSelected") })
					}) : isFolderMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						style: { borderColor: "var(--md-outline-variant)" },
						children: fromFolderQueue.map((folder, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Folder, { className: "h-4 w-4 shrink-0 opacity-80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-medium",
										children: folder.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs tabular-nums",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("xboxFilesSummary", {
											files: folder.files.length,
											size: formatBytes(folder.totalBytes, locale)
										})
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: running,
								onClick: () => setFromFolderQueue((prev) => prev.filter((_, i) => i !== idx)),
								className: "glass-press flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-30 cursor-pointer",
								"aria-label": t("btnRemove"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash, { className: "h-4 w-4" })
							})]
						}, folder.id))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						style: { borderColor: "var(--md-outline-variant)" },
						children: currentList.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-2.5",
								children: [action === "merge" && idx === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, {
									className: "h-4 w-4 shrink-0",
									style: { color: "var(--md-primary)" }
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(File, { className: "h-4 w-4 shrink-0 opacity-80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-medium",
										children: item.file.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs tabular-nums",
										style: { color: item.error ? "var(--md-error)" : "var(--md-on-surface-variant)" },
										children: item.error ? item.error : [formatBytes(item.file.size, locale), item.entries ? `${item.entries.length} entries` : null].filter(Boolean).join(" · ")
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 items-center gap-1",
								children: [
									item.entries && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setInspectModal({
											filename: item.file.name,
											entries: item.entries
										}),
										className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-80 hover:bg-white/10 hover:opacity-100 cursor-pointer",
										title: t("switchInspectTitle"),
										"aria-label": t("switchInspectTitle"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "h-4 w-4" })
									}),
									action === "merge" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: running || idx === 0,
										onClick: () => moveMergeItem(idx, -1),
										className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-25 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-4 w-4" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: running || idx === mergeFiles.length - 1,
										onClick: () => moveMergeItem(idx, 1),
										className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-25 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-4 w-4" })
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: running,
										onClick: () => setCurrentList((prev) => prev.filter((_, i) => i !== idx)),
										className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-30 cursor-pointer",
										"aria-label": t("btnRemove"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash, { className: "h-4 w-4" })
									})
								]
							})]
						}, item.id))
					})
				}),
				showKeysCard && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "m3-card glass-refract-rim space-y-3 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
									className: "h-4 w-4 shrink-0",
									style: { color: keysValid ? "var(--md-primary)" : action === "fromFolder" ? "var(--md-on-surface-variant)" : "var(--md-error)" }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate text-sm font-medium",
									style: { color: keysValid ? "var(--md-on-surface)" : action === "fromFolder" ? "var(--md-on-surface-variant)" : "var(--md-error)" },
									children: keysName || (action === "fromFolder" ? t("switchKeysOptionalPack") : t("switchKeysRequired"))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: keysInputRef,
								type: "file",
								className: "hidden",
								onChange: (e) => {
									const f = e.target.files?.[0];
									if (f) handlePickKeys(f);
									e.target.value = "";
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: running,
								onClick: () => keysInputRef.current?.click(),
								className: "m3-outlined-btn shrink-0 !min-h-[38px] !py-1.5 !px-3.5 text-xs",
								children: t("btnBrowseKeys")
							})
						]
					}), action === "compress" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t pt-3",
						style: { borderColor: "var(--md-outline-variant)" },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-1 text-center text-xs font-medium tabular-nums",
							children: [
								t("compressionLevel"),
								": ",
								compressLevel
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 1,
							max: 22,
							value: compressLevel,
							onChange: (e) => setCompressLevel(Number(e.target.value)),
							className: "w-full accent-[var(--md-primary)]"
						})]
					})]
				}),
				running && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "m3-progress-track",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "m3-progress-bar",
							style: { width: `${Math.round(progress.fraction * 100)}%` }
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-sm tabular-nums",
						style: { color: "var(--md-on-surface-variant)" },
						children: progress.message
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center pb-2",
					children: running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => abortRef.current?.abort(),
						className: "m3-filled-btn",
						style: {
							background: "var(--md-error)",
							color: "var(--md-on-error)"
						},
						children: t("btnCancel")
					}) : action === "merge" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: mergeFiles.length < 2,
						onClick: handleMerge,
						className: "m3-filled-btn",
						children: t("btnMerge")
					}) : action === "toFolder" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: toFolderFiles.length === 0 || !keysValid,
						onClick: handleToFolder,
						className: "m3-filled-btn",
						children: t("switchBtnToFolder")
					}) : action === "fromFolder" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: fromFolderQueue.length === 0,
						onClick: handleFromFolder,
						className: "m3-filled-btn",
						children: t("switchBtnFromFolder")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: currentList.length === 0,
						onClick: () => showInfo(t("switchNativeRequired")),
						className: "m3-filled-btn",
						children: action === "unmerge" ? t("btnUnmerge") : action === "compress" ? t("btnCompress") : t("btnDecompress")
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchContentsDialog, {
			open: inspectModal !== null,
			filename: inspectModal?.filename ?? "",
			entries: inspectModal?.entries ?? null,
			onClose: () => setInspectModal(null)
		})]
	});
};
// src/tabs/SettingsView.tsx
var THEME_CARDS = [
	{
		id: "black",
		labelKey: "themeBlack",
		icon: Moon,
		previewBg: "linear-gradient(135deg, #06070b 0%, #141724 100%)",
		previewText: "#f4f6fb"
	},
	{
		id: "white",
		labelKey: "themeWhite",
		icon: Sun,
		previewBg: "linear-gradient(135deg, #f8fafc 0%, #e2e8f5 100%)",
		previewText: "#0e1320"
	},
	{
		id: "colorful",
		labelKey: "themeColorful",
		icon: Sparkles,
		previewBg: "linear-gradient(135deg, #1d2b64 0%, #7c3aed 52%, #ec4899 100%)",
		previewText: "#ffffff"
	}
];
var SettingsView = ({ onBack }) => {
	const { settings, updateSettings, t, showInfo } = useApp();
	const [creditsOpen, setCreditsOpen] = (0, import_react.useState)(false);
	const [nativeAndroid] = (0, import_react.useState)(() => isNativeAndroid());
	const [storageGranted, setStorageGranted] = (0, import_react.useState)(() => hasAllFilesAccess());
	(0, import_react.useEffect)(() => {
		if (!nativeAndroid) return;
		setStorageGranted(hasAllFilesAccess());
		const unsub = onStoragePermissionChange((ok) => setStorageGranted(ok));
		const onFocus = () => setStorageGranted(hasAllFilesAccess());
		window.addEventListener("focus", onFocus);
		return () => {
			unsub();
			window.removeEventListener("focus", onFocus);
		};
	}, [nativeAndroid]);
	const effective = resolveEffectiveTuning(settings);
	const tuningLocked = settings.performancePreset !== "custom";
	const cores = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 16;
	const presetDesc = (p) => {
		switch (p) {
			case "weak": return t("presetWeakDesc");
			case "mid": return t("presetMidDesc");
			case "high": return t("presetHighDesc");
			case "custom": return t("presetCustomDesc");
		}
	};
	const handleClearCache = () => {
		localStorage.removeItem("finalrom_3ds_keys_text_v1");
		localStorage.removeItem("finalrom_3ds_keys_name_v1");
		localStorage.removeItem("finalrom_switch_keys_text_v1");
		localStorage.removeItem("finalrom_switch_keys_name_v1");
		window.dispatchEvent(new Event("finalrom-cache-cleared"));
		showInfo(t("cacheCleared"));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-full flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "glass-floating-dock mx-3 mt-3 flex h-14 shrink-0 items-center gap-3 rounded-full px-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onBack,
					className: "glass-press flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg)] cursor-pointer",
					"aria-label": "Back",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-5 w-5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-lg font-semibold tracking-tight",
					children: t("settingsTitle")
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex-1 overflow-y-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto max-w-3xl space-y-5 p-4 pb-12",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "glass-card glass-refract-rim space-y-4 p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-bold uppercase tracking-wide opacity-80",
									children: t("settingsGroupAppearance")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-medium",
										children: t("language")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: settings.languageCode ?? "",
										onChange: (e) => updateSettings({ languageCode: e.target.value === "" ? null : e.target.value }),
										style: {
											background: "var(--glass-bg-elevated)",
											color: "var(--md-on-surface)",
											borderColor: "var(--glass-border)"
										},
										className: "min-h-[40px] w-52 rounded-full border px-4 py-2 text-sm outline-none cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: t("languageSystem")
										}), SUPPORTED_LANGUAGES.map((lang) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: lang.code,
											children: lang.label
										}, lang.code))]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-medium",
										children: t("themeMode")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 gap-3 pt-1",
										children: THEME_CARDS.map((card) => {
											const Icon = card.icon;
											const active = settings.themeFlavor === card.id;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => updateSettings({ themeFlavor: card.id }),
												className: "glass-press flex flex-col items-center gap-2 rounded-3xl border p-3.5 text-xs font-semibold cursor-pointer",
												style: {
													background: card.previewBg,
													color: card.previewText,
													borderColor: active ? "var(--md-primary)" : "var(--glass-border)",
													boxShadow: active ? "0 0 0 2px var(--md-primary), 0 10px 24px -8px rgba(var(--accent-rgb), 0.45)" : "inset 0 1px 0 0 rgba(255,255,255,0.22)"
												},
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "whitespace-nowrap",
													children: t(card.labelKey)
												})]
											}, card.id);
										})
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "glass-card glass-refract-rim space-y-3 p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold uppercase tracking-wide opacity-80",
								children: t("settingsGroupPerformance")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-medium",
										children: t("performancePresetTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs",
										style: { color: "var(--md-on-surface-variant)" },
										children: settings.performancePreset === "custom" ? t("performanceCustomNote") : `${presetDesc(settings.performancePreset)} ${t("performanceAutoNote")}`
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: settings.performancePreset,
									onChange: (e) => updateSettings({ performancePreset: e.target.value }),
									style: {
										background: "var(--glass-bg-elevated)",
										color: "var(--md-on-surface)",
										borderColor: "var(--glass-border)"
									},
									className: "min-h-[40px] w-52 shrink-0 rounded-full border px-4 py-2 text-sm outline-none cursor-pointer",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "weak",
											children: t("presetWeak")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "mid",
											children: t("presetMid")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "high",
											children: t("presetHigh")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "custom",
											children: t("presetCustom")
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "glass-card glass-refract-rim space-y-4 p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-bold uppercase tracking-wide opacity-80",
									children: t("settingsGroup3ds")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `flex items-center justify-between gap-4 ${tuningLocked ? "pointer-events-none opacity-45" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-medium",
										children: t("parallelism")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs",
										style: { color: "var(--md-on-surface-variant)" },
										children: [
											effective.parallelism,
											" ",
											t("parallelismDesc").toLowerCase()
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: settings.parallelism <= 1,
												onClick: () => updateSettings({ parallelism: settings.parallelism - 1 }),
												className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "h-4 w-4" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "w-6 text-center text-sm font-semibold tabular-nums",
												children: effective.parallelism
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: settings.parallelism >= 16,
												onClick: () => updateSettings({ parallelism: settings.parallelism + 1 }),
												className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" })
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between gap-4 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-medium",
										children: t("trimPadding")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("trimPaddingDesc")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: settings.trimPadding,
										onChange: (e) => updateSettings({ trimPadding: e.target.checked }),
										className: "h-5 w-5 accent-[var(--md-primary)] cursor-pointer"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "glass-card glass-refract-rim space-y-3 p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold uppercase tracking-wide opacity-80",
								children: t("settingsGroupPatcher")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center justify-between gap-4 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm font-medium",
									children: t("ignoreChecksum")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs",
									style: { color: "var(--md-on-surface-variant)" },
									children: t("ignoreChecksumSubtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: settings.ignoreChecksum,
									onChange: (e) => updateSettings({ ignoreChecksum: e.target.checked }),
									className: "h-5 w-5 accent-[var(--md-primary)] cursor-pointer"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "glass-card glass-refract-rim space-y-3 p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold uppercase tracking-wide opacity-80",
								children: t("settingsGroupChd")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex items-center justify-between gap-4 pt-1 ${tuningLocked ? "pointer-events-none opacity-45" : ""}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm font-medium",
									children: t("chdThreadsTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs",
									style: { color: "var(--md-on-surface-variant)" },
									children: effective.chdNumProcessors === 0 ? t("chdThreadsAll") : t("chdThreadsCount", { count: effective.chdNumProcessors })
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: settings.chdNumProcessors <= 0,
											onClick: () => updateSettings({ chdNumProcessors: settings.chdNumProcessors - 1 }),
											className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "h-4 w-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-8 text-center text-sm font-semibold tabular-nums",
											children: effective.chdNumProcessors === 0 ? t("settingsAll") : effective.chdNumProcessors
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: settings.chdNumProcessors >= cores,
											onClick: () => updateSettings({ chdNumProcessors: settings.chdNumProcessors + 1 }),
											className: "glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" })
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "glass-card glass-refract-rim space-y-2 p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-bold uppercase tracking-wide opacity-80",
									children: t("settingsGroupSystem")
								}),
								nativeAndroid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-h-[52px] items-center justify-between gap-3 rounded-2xl px-3 py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex min-w-0 items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HardDrive, {
											className: "h-5 w-5 shrink-0",
											style: { color: storageGranted ? "var(--md-success)" : "var(--md-primary)" }
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-sm font-medium",
												children: t("androidStorageTitle")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs",
												style: { color: "var(--md-on-surface-variant)" },
												children: storageGranted ? t("androidStorageGranted") : t("androidStorageDesc")
											})]
										})]
									}), storageGranted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "h-5 w-5 shrink-0",
										style: { color: "var(--md-success)" }
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => requestAllFilesAccess(),
										className: "m3-filled-btn shrink-0 !min-h-[36px] !py-1.5 !px-3.5 text-xs whitespace-nowrap",
										children: t("androidStorageGrantBtn")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleClearCache,
									className: "glass-press flex min-h-[48px] w-full items-center justify-between rounded-2xl px-3 py-2 text-left hover:bg-[var(--glass-bg-elevated)] cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-medium",
										children: t("clearCache")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("clearCacheSubtitle")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-5 w-5 opacity-75" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setCreditsOpen(true),
									className: "glass-press flex min-h-[48px] w-full items-center justify-between rounded-2xl px-3 py-2 text-left hover:bg-[var(--glass-bg-elevated)] cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-medium",
										children: t("creditsTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs",
										style: { color: "var(--md-on-surface-variant)" },
										children: t("creditsSubtitle")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-5 w-5 opacity-75" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col items-center gap-1 pt-4 text-center",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-base font-bold",
											children: "Yasome"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs",
											style: { color: "var(--md-on-surface-variant)" },
											children: t("versionLabel", { version: "1.0.0" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "https://github.com/Yasome/FinalRom",
											target: "_blank",
											rel: "noreferrer",
											className: "glass-press mt-1 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium hover:bg-[var(--glass-bg-elevated)]",
											style: { color: "var(--md-primary)" },
											children: ["GitHub", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5" })]
										})
									]
								})
							]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditsDialog, {
				open: creditsOpen,
				onClose: () => setCreditsOpen(false)
			})
		]
	});
};
// src/App.tsx
var THEME_OPTIONS = [
	{
		id: "black",
		labelKey: "themeBlack",
		icon: Moon
	},
	{
		id: "white",
		labelKey: "themeWhite",
		icon: Sun
	},
	{
		id: "colorful",
		labelKey: "themeColorful",
		icon: Sparkles
	}
];
var FinalRomShell = () => {
	const { settings, updateSettings, themeFlavor, t } = useApp();
	const [activeTab, setActiveTab] = (0, import_react.useState)("3ds");
	const [showSettings, setShowSettings] = (0, import_react.useState)(false);
	const navItems = [
		{
			id: "3ds",
			label: t("tabThreeDs"),
			icon: Lock
		},
		{
			id: "patcher",
			label: t("tabPatcher"),
			icon: Wrench
		},
		{
			id: "chd",
			label: t("tabChd"),
			icon: Disc
		},
		{
			id: "xbox",
			label: t("tabXbox"),
			icon: Gamepad2
		},
		{
			id: "switch",
			label: t("tabSwitch"),
			icon: Layers
		}
	];
	const shellContent = showSettings ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "relative z-10 flex h-full flex-col tab-panel-animate",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsView, { onBack: () => setShowSettings(false) })
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative z-10 flex h-full flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "glass-floating-dock mx-3 mt-3 flex h-14 shrink-0 items-center justify-between gap-2 rounded-full px-3.5 sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 shadow-sm",
						style: {
							background: "linear-gradient(135deg, color-mix(in srgb, var(--md-primary) 90%, #fff 20%), var(--md-primary))",
							color: "var(--md-on-primary)"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Disc, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "truncate text-base sm:text-lg font-semibold tracking-tight",
						children: t("appTitle")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex shrink-0 items-center gap-1.5 sm:gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "radiogroup",
						"aria-label": t("themeMode"),
						className: "glass-segmented flex items-center gap-0.5",
						children: THEME_OPTIONS.map((opt) => {
							const Icon = opt.icon;
							const active = themeFlavor === opt.id && settings.themeFlavor === opt.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "radio",
								"aria-checked": active,
								onClick: () => updateSettings({ themeFlavor: opt.id }),
								title: t(opt.labelKey),
								"data-active": active,
								className: "glass-segment-btn inline-flex min-h-[34px] items-center gap-1.5 px-2.5 sm:px-3 py-1 text-xs font-medium cursor-pointer whitespace-nowrap",
								style: { color: active ? "var(--md-on-surface)" : "var(--md-on-surface-variant)" },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3.5 w-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden md:inline",
									children: t(opt.labelKey)
								})]
							}, opt.id);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setShowSettings(true),
						title: t("settingsTitle"),
						"aria-label": t("settingsTitle"),
						className: "glass-press flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "h-5 w-5" })
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					"aria-label": "Primary",
					className: "glass-floating-dock my-3 ml-3 hidden sm:flex w-[88px] shrink-0 flex-col items-center justify-center gap-2 rounded-[30px] p-2",
					children: navItems.map((item) => {
						const Icon = item.icon;
						const selected = activeTab === item.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setActiveTab(item.id),
							className: "glass-press flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-full px-1 py-2 text-[11px] font-medium cursor-pointer whitespace-nowrap",
							style: selected ? {
								background: "var(--glass-bg)",
								border: "1px solid var(--glass-border)",
								boxShadow: "inset 0 1px 0 0 var(--glass-specular), 0 6px 18px -6px rgba(var(--accent-rgb), 0.38)",
								color: "var(--md-on-surface)"
							} : {
								border: "1px solid transparent",
								color: "var(--md-on-surface-variant)"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								className: "h-5 w-5 transition-transform",
								style: selected ? { color: "var(--md-primary)" } : void 0
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: selected ? "font-semibold" : "font-medium",
								children: item.label
							})]
						}, item.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					className: "flex min-h-0 flex-1 justify-center overflow-y-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-full w-full max-w-4xl flex flex-col",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "px-4 pt-3 empty:hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AndroidStorageBanner, {})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: activeTab === "3ds" ? "flex-1 min-h-0 tab-panel-animate" : "hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThreeDsTab, {})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: activeTab === "patcher" ? "flex-1 min-h-0 tab-panel-animate" : "hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PatcherTab, {})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: activeTab === "chd" ? "flex-1 min-h-0 tab-panel-animate" : "hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChdTab, {})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: activeTab === "xbox" ? "flex-1 min-h-0 tab-panel-animate" : "hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(XboxTab, {})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: activeTab === "switch" ? "flex-1 min-h-0 tab-panel-animate" : "hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchTab, {})
							})
						]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": "Mobile Navigation",
				className: "glass-floating-dock mx-3 mb-3 flex sm:hidden shrink-0 items-center justify-around gap-1 rounded-full px-2 py-1.5",
				children: navItems.map((item) => {
					const Icon = item.icon;
					const selected = activeTab === item.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveTab(item.id),
						className: "glass-press flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-medium cursor-pointer whitespace-nowrap",
						style: selected ? {
							background: "var(--glass-bg)",
							border: "1px solid var(--glass-border)",
							boxShadow: "inset 0 1px 0 0 var(--glass-specular)",
							color: "var(--md-on-surface)"
						} : {
							border: "1px solid transparent",
							color: "var(--md-on-surface-variant)"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
							className: "h-4 w-4",
							style: selected ? { color: "var(--md-primary)" } : void 0
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate max-w-full px-1",
							children: item.label
						})]
					}, item.id);
				})
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "liquid-canvas flex h-full flex-col",
		style: { color: "var(--md-on-surface)" },
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				"aria-hidden": "true",
				className: "pointer-events-none fixed h-0 w-0 opacity-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("filter", {
					id: "liquid-glass-refract",
					x: "-10%",
					y: "-10%",
					width: "120%",
					height: "120%",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("feTurbulence", {
						type: "fractalNoise",
						baseFrequency: "0.012 0.018",
						numOctaves: "2",
						seed: "7",
						result: "noise"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("feDisplacementMap", {
						in: "SourceGraphic",
						in2: "noise",
						scale: "4",
						xChannelSelector: "R",
						yChannelSelector: "G"
					})]
				}) })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "liquid-orb liquid-orb-1",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "liquid-orb liquid-orb-2",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "liquid-orb liquid-orb-3",
				"aria-hidden": "true"
			}),
			shellContent
		]
	});
};
var App = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FinalRomShell, {}) });
// src/main.tsx
import_client.createRoot(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.StrictMode, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}) }));
