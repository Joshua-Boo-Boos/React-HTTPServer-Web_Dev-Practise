import { useEffect, useState } from 'react'
import './ToDoComponent.css';

function ToDoComponent() {
    const [newToDoText, setNewToDoText] = useState('');
    const [toDoItems, setToDoItems] = useState([]);
    const [typeOfToDoItem, setTypeOfToDoItem] = useState('');
    const [priorityValue, setPriorityValue] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [theme, setTheme] = useState('dark');
    const [textColor, setTextColor] = useState('black');
    const addToDoItem = () => {
    if (newToDoText !== '' && dueDate !== '' && priorityValue !== '') {
        const dateTimeKey = new Date();
        const liIDValue = dateTimeKey.getTime();
        const inputIDValue = dateTimeKey.getTime() + 1;
        const newToDoItems = [...toDoItems, {text: newToDoText, completed: false, priority: priorityValue, due_date: dueDate, liID: liIDValue, inputID: inputIDValue}];
        setToDoItems(newToDoItems);
        setNewToDoText('');
        setDueDate('');
        localStorage.setItem('storedToDoArray', JSON.stringify(newToDoItems));
        console.log('storedToDoArray set as: ', JSON.stringify(newToDoItems));
    } else if (newToDoText === '' || dueDate === '' || priorityValue === '') {
        alert('Please enter a valid ToDo item text, a valid due date and a valid priority value!');
    }
    };
    const deleteListItem = (providedId) => {
    const newToDoItems = toDoItems.filter(item => item.id !== providedId);
    setToDoItems(newToDoItems);
    };
    const setCompletedToDoItem = (providedId) => {
    console.log('setcompletedtodoitem run with: ', providedId);
    const newToDoItems = [...toDoItems];
    newToDoItems[providedId].completed = !newToDoItems[providedId].completed;
    setToDoItems(newToDoItems);
    }
    const capitaliseString = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
    }
    useEffect(() => {
    const storedToDos = localStorage.getItem('storedToDoArray');
    
    const intervalId = setInterval(() => {
        const dateTimeObject = new Date();
        const hours = dateTimeObject.getHours();
        if (hours < 6 || hours > 18) {
        setTheme('dark');
        setTextColor('white');
        } else {
        setTheme('light');
        setTextColor('black');
        };
    }, 1000);
    if (storedToDos) {
        setToDoItems(JSON.parse(storedToDos));
        console.log('JSON.parse(storedToDos): ', JSON.parse(storedToDos));
    }
    return () => clearInterval(intervalId);
    }, [])
    return (
    <>
        <div style={{backgroundColor: theme === 'dark' ? 'rgb(80,80,80)' : 'rgb(220,220,220)', color: textColor === 'black' ? 'black' : 'white'}} className="card">
        <h1>ToDo App</h1>
        <div className="new-todo-elements">
            <input placeholder='Enter ToDo Text here' value={newToDoText} onChange={(e) => setNewToDoText(e.target.value)} type="text" className="todo-input" />
            <select value={priorityValue} onChange={(e) => setPriorityValue(e.target.value)}>
            <option value="" disabled hidden>
                Choose Priority
            </option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            </select>
            <input placeholder='Enter Due Date Here' value={dueDate} onChange={(e) => setDueDate(e.target.value)} type="text" className="due-date-input" />
            <button onClick={() => addToDoItem()} className="add-todo-button">
            Add Item
            </button>
        </div>
        <select value={typeOfToDoItem} onChange={(e) => setTypeOfToDoItem(e.target.value)}>
            <option value="" disabled hidden>
            Select Type Of ToDo Item
            </option>
            <option value="all">All</option>
            <option value='not-done'>Incomplete</option>
            <option value='done'>Complete</option>
        </select>
        <ul className="todo-items-list">
            {toDoItems.map(
            (text, index) => (
                (typeOfToDoItem === 'all') ? (
                <li key={toDoItems[index].liID}>
                    <div className="list-item-div">
                    {toDoItems[index].text} - Priority: {capitaliseString(toDoItems[index].priority)} - Due Date: {toDoItems[index].completed ? 'Already Completed' : toDoItems[index].due_date}
                    <button onClick={() => deleteListItem(toDoItems[index].id)}className="remove-list-item-button">Remove Item</button>
                    <label>Completed:</label>
                    <input checked={toDoItems[index].completed} onChange={() => setCompletedToDoItem(toDoItems[index].id)} key={toDoItems[index].inputID} type="checkbox" className="completed-input" />
                    </div>
                </li>
                ) : ((typeOfToDoItem === 'done' && toDoItems[index].completed) ? (
                <li key={toDoItems[index].liID}>
                    <div className="list-item-div">
                    {toDoItems[index].text} - Priority: {capitaliseString(toDoItems[index].priority)} - Due Date: Already Completed
                    <button onClick={() => deleteListItem(toDoItems[index].id)}className="remove-list-item-button">Remove Item</button>
                    <label>Completed:</label>
                    <input checked={toDoItems[index].completed} onChange={() => setCompletedToDoItem(toDoItems[index].id)} key={toDoItems[index].inputID} type="checkbox" className="completed-input" />
                    </div>
                </li>
                ) : (typeOfToDoItem === 'not-done' && toDoItems[index].completed == false && (
                    <li key={toDoItems[index].liID}>
                        <div className="list-item-div">
                        {toDoItems[index].text} - Priority: {capitaliseString(toDoItems[index].priority)} - Due Date: {toDoItems[index].due_date}
                        <button onClick={() => deleteListItem(toDoItems[index].id)}className="remove-list-item-button">Remove Item</button>
                        <label>Completed:</label>
                        <input checked={toDoItems[index].completed} onChange={() => setCompletedToDoItem(toDoItems[index].id)} key={toDoItems[index].inputID} type="checkbox" className="completed-input" />
                        </div>
                    </li>
                    )
                )
                )
            )
            )}
        </ul>
        <button onClick={(e) => {localStorage.clear(); setToDoItems([]);}} className="clear-all-li">
            Clear All List Items
        </button>
        </div>
    </>
    )
}

export default ToDoComponent